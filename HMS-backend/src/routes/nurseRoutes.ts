import { Router } from 'express'
import { createNurse, createNurseAssignment, deactivateNurse, endNurseAssignment, listNurseAssignments, listNursesHandler, manageNurseShifts, updateNurse } from '../controllers/nurseController'
import { requireRoles } from '../middleware/roleMiddleware'

const router = Router()
router.get('/assignments', requireRoles('admin', 'nurse'), listNurseAssignments)
router.post('/assignments', requireRoles('admin'), createNurseAssignment)
router.patch('/assignments/:assignmentId/end', requireRoles('admin'), endNurseAssignment)
router.get('/', requireRoles('admin', 'nurse'), listNursesHandler)
router.post('/', requireRoles('admin'), createNurse)
router.get('/:id/shifts', requireRoles('admin', 'nurse'), manageNurseShifts)
router.post('/:id/shifts', requireRoles('admin'), manageNurseShifts)
router.patch('/:id', requireRoles('admin'), updateNurse)
router.delete('/:id', requireRoles('admin'), deactivateNurse)

export default router