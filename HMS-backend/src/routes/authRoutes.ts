import { Router } from 'express'
import { login, me } from '../controllers/authController'
import { authenticate } from '../middleware/authMiddleware'

const router = Router()
router.post('/login', login)
router.get('/me', authenticate, me)
router.post('/logout', authenticate, (_request, response) => {
  response.status(204).end()
})

export default router