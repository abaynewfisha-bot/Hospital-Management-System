import { Router } from 'express'
import { createPrescription, dispensePrescription, getPrescription, listPrescriptionsHandler } from '../controllers/prescriptionController'
import { requireRoles } from '../middleware/roleMiddleware'

const router = Router()
router.get('/', requireRoles('admin', 'doctor', 'pharmacist'), listPrescriptionsHandler)
router.post('/', requireRoles('admin', 'doctor'), createPrescription)
router.get('/:id', requireRoles('admin', 'doctor', 'pharmacist'), getPrescription)
router.post('/:id/dispense', requireRoles('admin', 'pharmacist'), dispensePrescription)

export default router