import { Router } from 'express'
import { createAppointment, doctorAvailability, listAppointmentsHandler, rescheduleAppointment, updateAppointmentStatus } from '../controllers/appointmentController'
import { requireRoles } from '../middleware/roleMiddleware'

const router = Router()
router.get('/availability', requireRoles('admin', 'receptionist', 'doctor'), doctorAvailability)
router.get('/', requireRoles('admin', 'receptionist', 'doctor', 'nurse'), listAppointmentsHandler)
router.post('/', requireRoles('admin', 'receptionist', 'doctor'), createAppointment)
router.patch('/:id/reschedule', requireRoles('admin', 'receptionist', 'doctor'), rescheduleAppointment)
router.patch('/:id/status', requireRoles('admin', 'receptionist', 'doctor'), updateAppointmentStatus)

export default router