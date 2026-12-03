import { Router } from 'express'
import { createDoctor, deactivateDoctor, doctorStats, getDoctor, listDoctorsHandler, updateDoctor } from '../controllers/doctorController'
import { requireRoles } from '../middleware/roleMiddleware'

const router = Router()
router.get('/stats', requireRoles('admin'), doctorStats)
router.get('/', requireRoles('admin', 'receptionist', 'doctor', 'nurse'), listDoctorsHandler)
router.post('/', requireRoles('admin'), createDoctor)
router.get('/:id', requireRoles('admin', 'receptionist', 'doctor'), getDoctor)
router.patch('/:id', requireRoles('admin'), updateDoctor)
router.delete('/:id', requireRoles('admin'), deactivateDoctor)

export default router