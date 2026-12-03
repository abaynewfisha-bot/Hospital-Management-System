import { randomUUID } from 'node:crypto'
import type { Request, Response } from 'express'
import { pool } from '../config/database'
import { listPayments } from '../models/paymentModel'
import { asyncHandler, bodyObject, camelize, numericId, pagination, requiredText, sendData } from '../utils/http'
import { HttpError } from '../utils/http'

function paymentNumber() {
  return `PAY-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`
}

function paymentMethod(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'method is required.')
  const method = value.toLowerCase().replace(/[\s-]+/g, '_')
  if (!['cash', 'card', 'credit_card', 'check', 'eft', 'bank_transfer', 'insurance', 'other'].includes(method)) {
    throw new HttpError(400, 'Payment method is not supported.')
  }
  return method
}

export const listPaymentsHandler = asyncHandler(async (request: Request, response: Response) => {
  const { limit, offset } = pagination(request)
  const result = await listPayments(limit, offset)
  sendData(response, result.rows.map(camelize))
})

export const createPayment = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const invoiceId = numericId(body.invoiceId, 'invoiceId')
  const amount = Number(body.amount)
  const adjustmentAmount = Number(body.adjustmentAmount ?? 0)
  if (!Number.isFinite(amount) || amount <= 0) throw new HttpError(400, 'amount must be greater than zero.')
  if (!Number.isFinite(adjustmentAmount) || adjustmentAmount < 0) throw new HttpError(400, 'adjustmentAmount cannot be negative.')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const invoice = await client.query(
      'SELECT id,total_amount,status FROM invoices WHERE id=$1 FOR UPDATE',
      [invoiceId],
    )
    if (!invoice.rowCount || invoice.rows[0].status === 'void') throw new HttpError(404, 'Open invoice not found.')
    const paid = await client.query(
      `SELECT COALESCE(SUM(amount),0) AS total FROM payments
       WHERE invoice_id=$1 AND status IN ('posted','completed')`,
      [invoiceId],
    )
    const balance = Number(invoice.rows[0].total_amount) - Number(paid.rows[0].total)
    if (amount + adjustmentAmount > balance + 0.005) throw new HttpError(409, 'Payment exceeds the invoice balance.')
    const status = body.status === undefined ? 'posted' : requiredText(body.status, 'status', 20).toLowerCase()
    if (!['pending', 'posted', 'completed', 'failed', 'refunded'].includes(status)) throw new HttpError(400, 'Payment status is not supported.')
    const result = await client.query(
      `INSERT INTO payments
       (payment_number,invoice_id,amount,adjustment_amount,payer,claim_reference,remittance_number,
        method,status,transaction_reference,received_by,paid_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,CASE WHEN $9 IN ('posted','completed') THEN NOW() END)
       RETURNING *`,
      [
        paymentNumber(), invoiceId, amount, adjustmentAmount,
        body.payer ?? null, body.claimReference ?? null, body.remittanceNumber ?? null,
        paymentMethod(body.method), status, body.transactionReference ?? null, request.user!.id,
      ],
    )
    const newPaid = Number(paid.rows[0].total) + (['posted', 'completed'].includes(status) ? amount : 0)
    const invoiceStatus = newPaid + 0.005 >= Number(invoice.rows[0].total_amount)
      ? 'paid'
      : newPaid > 0
        ? 'partially_paid'
        : invoice.rows[0].status
    await client.query('UPDATE invoices SET status=$1,updated_at=NOW() WHERE id=$2', [invoiceStatus, invoiceId])
    await client.query('COMMIT')
    sendData(response, camelize(result.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const listInvoices = asyncHandler(async (request: Request, response: Response) => {
  const { limit, offset } = pagination(request)
  const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : ''
  const status = typeof request.query.status === 'string' ? request.query.status.toLowerCase() : null
  const result = await pool.query(
    `SELECT i.*,p.patient_number,p.first_name AS patient_first_name,p.last_name AS patient_last_name,
            COALESCE(SUM(pay.amount) FILTER (WHERE pay.status IN ('posted','completed')),0) AS paid_amount
     FROM invoices i JOIN patients p ON p.id=i.patient_id
     LEFT JOIN payments pay ON pay.invoice_id=i.id
     WHERE ($1='' OR i.invoice_number ILIKE '%'||$1||'%'
       OR p.patient_number ILIKE '%'||$1||'%' OR p.first_name ILIKE '%'||$1||'%'
       OR p.last_name ILIKE '%'||$1||'%')
       AND ($2::invoice_status IS NULL OR i.status=$2::invoice_status)
     GROUP BY i.id,p.patient_number,p.first_name,p.last_name
     ORDER BY i.created_at DESC LIMIT $3 OFFSET $4`,
    [search, status, limit, offset],
  )
  sendData(response, result.rows.map(camelize))
})

export const getInvoice = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const invoice = await pool.query(
    `SELECT i.*,p.patient_number,p.first_name AS patient_first_name,p.last_name AS patient_last_name
     FROM invoices i JOIN patients p ON p.id=i.patient_id WHERE i.id=$1`,
    [id],
  )
  if (!invoice.rowCount) throw new HttpError(404, 'Invoice not found.')
  const [items, payments] = await Promise.all([
    pool.query('SELECT * FROM invoice_items WHERE invoice_id=$1 ORDER BY id', [id]),
    pool.query('SELECT * FROM payments WHERE invoice_id=$1 ORDER BY created_at DESC', [id]),
  ])
  sendData(response, {
    ...camelize(invoice.rows[0]),
    items: items.rows.map(camelize),
    payments: payments.rows.map(camelize),
  })
})

export const createInvoice = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const patientId = numericId(body.patientId, 'patientId')
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100) {
    throw new HttpError(400, 'items must contain between 1 and 100 invoice lines.')
  }
  const items = body.items.map((item, index) => {
    const line = bodyObject(item)
    const quantity = Number(line.quantity)
    const unitPrice = Number(line.unitPrice)
    if (!Number.isFinite(quantity) || quantity <= 0) throw new HttpError(400, `items[${index}].quantity must be greater than zero.`)
    if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new HttpError(400, `items[${index}].unitPrice cannot be negative.`)
    return {
      description: requiredText(line.description, `items[${index}].description`, 240),
      quantity,
      unitPrice,
    }
  })
  const taxAmount = Number(body.taxAmount ?? 0)
  if (!Number.isFinite(taxAmount) || taxAmount < 0) throw new HttpError(400, 'taxAmount cannot be negative.')
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const total = Number((subtotal + taxAmount).toFixed(2))
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const patient = await client.query('SELECT id FROM patients WHERE id=$1 AND is_active=TRUE', [patientId])
    if (!patient.rowCount) throw new HttpError(404, 'Patient not found.')
    const invoiceNumber = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`
    const invoice = await client.query(
      `INSERT INTO invoices
       (invoice_number,patient_id,appointment_id,currency,subtotal,tax_amount,total_amount,due_at,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        invoiceNumber, patientId,
        body.appointmentId === undefined || body.appointmentId === null ? null : numericId(body.appointmentId, 'appointmentId'),
        typeof body.currency === 'string' ? body.currency.toUpperCase() : 'USD',
        subtotal, taxAmount, total, body.dueAt ?? null, request.user!.id,
      ],
    )
    for (const item of items) {
      await client.query(
        'INSERT INTO invoice_items (invoice_id,description,quantity,unit_price) VALUES ($1,$2,$3,$4)',
        [invoice.rows[0].id, item.description, item.quantity, item.unitPrice],
      )
    }
    await client.query('COMMIT')
    sendData(response, camelize(invoice.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const updateInvoiceStatus = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const status = requiredText(body.status, 'status', 24).toLowerCase()
  if (!['issued', 'void'].includes(status)) throw new HttpError(400, 'Invoice status can only be issued or void through this endpoint.')
  const result = await pool.query(
    `UPDATE invoices SET status=$1,
     issued_at=CASE WHEN $1='issued' THEN COALESCE(issued_at,NOW()) ELSE issued_at END,
     updated_at=NOW() WHERE id=$2 AND status IN ('draft','pending','issued') RETURNING *`,
    [status, id],
  )
  if (!result.rowCount) throw new HttpError(409, 'Invoice cannot be changed from its current status.')
  sendData(response, camelize(result.rows[0]))
})