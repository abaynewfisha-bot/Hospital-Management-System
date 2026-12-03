import { Router } from 'express'
import { archivePatient, createPatient, getPatient, listPatients, patientHistory, updatePatient } from '../controllers/patientController'
import { requireRoles } from '../middleware/roleMiddleware'

const router = Router()
router.get('/', requireRoles('admin', 'receptionist', 'doctor', 'nurse', 'pharmacist', 'lab_technician', 'accountant'), listPatients)
router.post('/', requireRoles('admin', 'receptionist'), createPatient)
router.get('/:id/history', requireRoles('admin', 'receptionist', 'doctor', 'nurse'), patientHistory)
router.get('/:id', requireRoles('admin', 'receptionist', 'doctor', 'nurse', 'pharmacist', 'lab_technician', 'accountant'), getPatient)
router.patch('/:id', requireRoles('admin', 'receptionist'), updatePatient)
router.delete('/:id', requireRoles('admin'), archivePatient)

export default router