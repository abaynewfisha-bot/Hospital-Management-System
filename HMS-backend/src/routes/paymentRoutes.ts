import { Router } from 'express'
import { createInvoice, createPayment, getInvoice, listInvoices, listPaymentsHandler, updateInvoiceStatus } from '../controllers/paymentController'
import { requireRoles } from '../middleware/roleMiddleware'

const router = Router()
router.get('/invoices', requireRoles('admin', 'receptionist', 'accountant'), listInvoices)
router.post('/invoices', requireRoles('admin', 'accountant'), createInvoice)
router.get('/invoices/:id', requireRoles('admin', 'receptionist', 'accountant'), getInvoice)
router.patch('/invoices/:id/status', requireRoles('admin', 'accountant'), updateInvoiceStatus)
router.get('/', requireRoles('admin', 'accountant'), listPaymentsHandler)
router.post('/', requireRoles('admin', 'accountant'), createPayment)

export default router