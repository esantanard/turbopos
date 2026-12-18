import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../src/utils/mailer.js', () => ({
  sendEmail: vi.fn(),
}));

import { sendEmail } from '../../../src/utils/mailer.js';
import EmailService from '../../../src/services/email.services.js';

describe('EmailService', () => {
  beforeEach(() => {
    process.env.FRONTEND_URL = 'https://app.turbopos.test';
    sendEmail.mockResolvedValue({ messageId: 'msg-1' });
  });

  it('sendVerificationEmail sends verification link with token to the recipient', async () => {
    await EmailService.sendVerificationEmail('ana@example.com', 'tok-123');

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail).toHaveBeenCalledWith({
      to: 'ana@example.com',
      subject: 'Confirma tu cuenta',
      html: expect.stringContaining('https://app.turbopos.test/auth/verify?token=tok-123'),
    });
  });

  it('sendRecoverAccess sends password reset link with token to the recipient', async () => {
    await EmailService.sendRecoverAccess('ana@example.com', 'rec-456');

    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail).toHaveBeenCalledWith({
      to: 'ana@example.com',
      subject: 'Recupera tu acceso',
      html: expect.stringContaining('https://app.turbopos.test/auth/reset-password?token=rec-456'),
    });
  });
});
