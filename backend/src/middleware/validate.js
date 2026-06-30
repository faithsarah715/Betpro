/**
 * Input validation middleware using express-validator.
 * Each exported array is a middleware chain for a specific route.
 */

import { body, param, query as qv, validationResult } from 'express-validator';

/* ── Reusable field rules ──────────────────────────────────────────── */
const emailRule = body('email')
  .isEmail().withMessage('A valid email address is required.')
  .normalizeEmail({ gmail_remove_dots: false })
  .isLength({ max: 254 }).withMessage('Email too long.');

const passwordRule = (field = 'password') =>
  body(field)
    .isLength({ min: 8, max: 128 }).withMessage('Password must be 8–128 characters.')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
    .matches(/[0-9]/).withMessage('Password must contain at least one number.')
    .trim();

const nameRule = (field, label) =>
  body(field)
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage(`${label} must be 2–100 characters.`)
    .matches(/^[\p{L}\s'\-]+$/u).withMessage(`${label} contains invalid characters.`);

/* ── Middleware to check result and short-circuit ──────────────────── */
export function checkValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const first = errors.array({ onlyFirstError: true })[0];
    return res.status(400).json({
      success: false,
      message: first.msg,
      field:   first.path || undefined,
    });
  }
  next();
}

/* ── Route-level validation chains ────────────────────────────────── */

export const validateRegister = [
  nameRule('full_name', 'Full name'),
  emailRule,
  passwordRule('password'),
  body('referralCode').optional().trim().isAlphanumeric().isLength({ max: 20 }),
  checkValidation,
];

export const validateLogin = [
  body('email').notEmpty().withMessage('Email is required.').isLength({ max: 254 }).normalizeEmail({ gmail_remove_dots: false }),
  body('password').notEmpty().withMessage('Password is required.').isLength({ max: 128 }).trim(),
  checkValidation,
];

export const validateChangePassword = [
  body('current_password').notEmpty().withMessage('Current password is required.').trim(),
  passwordRule('new_password'),
  checkValidation,
];

export const validateForgotPassword = [
  emailRule,
  checkValidation,
];

export const validateResetPassword = [
  body('token').notEmpty().trim().isLength({ min: 32, max: 128 }).withMessage('Invalid reset token.'),
  passwordRule('new_password'),
  checkValidation,
];

export const validateBetPlace = [
  body('stake').isFloat({ min: 100 }).withMessage('Minimum stake is ₦100.'),
  body('totalOdds').isFloat({ min: 1.01 }).withMessage('Invalid odds.'),
  body('selections').isArray({ min: 1, max: 20 }).withMessage('1–20 selections required.'),
  body('selections.*.home').trim().isLength({ min: 1, max: 200 }),
  body('selections.*.away').trim().isLength({ min: 1, max: 200 }),
  body('selections.*.odd').isFloat({ min: 1.01 }),
  body('selections.*.market').trim().isLength({ min: 1, max: 100 }),
  checkValidation,
];

export const validateWithdrawal = [
  body('amount').isFloat({ min: 100 }).withMessage('Minimum withdrawal is ₦100.'),
  body('bank_name').trim().isLength({ min: 2, max: 100 }).withMessage('Bank name required.'),
  body('account_number').trim().matches(/^\d{10}$/).withMessage('Account number must be 10 digits.'),
  body('account_name').trim().isLength({ min: 2, max: 100 }).withMessage('Account name required.'),
  checkValidation,
];

export const validateAdminLogin = [
  body('email').notEmpty().normalizeEmail({ gmail_remove_dots: false }).isLength({ max: 254 }),
  body('password').notEmpty().isLength({ max: 128 }).trim(),
  checkValidation,
];
