import { Router } from 'express'
import { addAllergy, createMedicalRecord, createVitals, deactivateAllergy, getMedicalRecord, listAllergies, listMedicalRecordsHandler, listVitals } from '../controllers/medicalRecordController'
import { requireRoles } from '../middleware/roleMiddleware'

const router = Router()
router.get('/', requireRoles('admin', 'doctor', 'nurse'), listMedicalRecordsHandler)
router.post('/', requireRoles('admin', 'doctor'), createMedicalRecord)
router.get('/patients/:patientId/vitals', requireRoles('admin', 'doctor', 'nurse'), listVitals)
router.post('/patients/:patientId/vitals', requireRoles('admin', 'doctor', 'nurse'), createVitals)
router.get('/patients/:patientId/allergies', requireRoles('admin', 'doctor', 'nurse'), listAllergies)
router.post('/patients/:patientId/allergies', requireRoles('admin', 'doctor', 'nurse'), addAllergy)
router.patch('/allergies/:id', requireRoles('admin', 'doctor'), deactivateAllergy)
router.get('/:id', requireRoles('admin', 'doctor', 'nurse'), getMedicalRecord)

export default router