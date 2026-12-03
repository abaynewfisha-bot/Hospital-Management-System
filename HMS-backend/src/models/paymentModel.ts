import { pool } from '../config/database'

export async function listPayments(limit: number, offset: number) {
  return pool.query(
    `SELECT pay.*,inv.invoice_number,inv.patient_id,p.patient_number,
            p.first_name AS patient_first_name,p.last_name AS patient_last_name
     FROM payments pay LEFT JOIN invoices inv ON inv.id=pay.invoice_id
     LEFT JOIN patients p ON p.id=inv.patient_id
     ORDER BY pay.created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset],
  )
}