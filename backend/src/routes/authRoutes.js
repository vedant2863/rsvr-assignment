import { Router } from 'express';
import { AuthController } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/signup', AuthController.signup);
router.post('/login/passcode', AuthController.loginWithPasscode);
router.post('/biometrics/register-challenge', requireAuth, AuthController.getBiometricRegisterChallenge);
router.post('/biometrics/register-verify', requireAuth, AuthController.verifyAndRegisterBiometric);
router.post('/biometrics/login-challenge', AuthController.getBiometricLoginChallenge);
router.post('/biometrics/login-verify', AuthController.verifyBiometricLogin);
router.post('/logout', requireAuth, AuthController.logout);

export default router;
