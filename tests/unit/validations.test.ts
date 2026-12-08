import { describe, it, expect } from 'vitest';
import * as z from 'zod/v4';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  profileSchema,
  chatRequestSchema,
  respondToChatRequestSchema,
  sendMessageSchema,
  blockSchema,
  reportSchema,
  adminActionSchema,
  matchingRoundSchema,
  paginationSchema,
} from '@/lib/validations/schemas';

describe('Validation Schemas', () => {
  describe('registerSchema', () => {
    it('validates correct registration data', () => {
      const validData = {
        username: 'testuser123',
        email: 'test@example.com',
        password: 'SecurePass123!',
        confirmPassword: 'SecurePass123!',
        agreeToRules: true,
        confirmEligibility: true,
      };
      const result = registerSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const invalidData = {
        username: 'testuser123',
        email: 'not-an-email',
        password: 'SecurePass123!',
        confirmPassword: 'SecurePass123!',
        agreeToRules: true,
        confirmEligibility: true,
      };
      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects weak password', () => {
      const invalidData = {
        username: 'testuser123',
        email: 'test@example.com',
        password: 'weak',
        confirmPassword: 'weak',
        agreeToRules: true,
        confirmEligibility: true,
      };
      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects mismatched passwords', () => {
      const invalidData = {
        username: 'testuser123',
        email: 'test@example.com',
        password: 'SecurePass123!',
        confirmPassword: 'DifferentPass123!',
        agreeToRules: true,
        confirmEligibility: true,
      };
      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects missing agreeToRules', () => {
      const invalidData = {
        username: 'testuser123',
        email: 'test@example.com',
        password: 'SecurePass123!',
        confirmPassword: 'SecurePass123!',
        agreeToRules: false,
        confirmEligibility: true,
      };
      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects username with invalid characters', () => {
      const invalidData = {
        username: 'test@user',
        email: 'test@example.com',
        password: 'SecurePass123!',
        confirmPassword: 'SecurePass123!',
        agreeToRules: true,
        confirmEligibility: true,
      };
      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('validates correct login data', () => {
      const validData = {
        email: 'test@example.com',
        password: 'anypassword',
      };
      const result = loginSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const invalidData = {
        email: 'not-an-email',
        password: 'anypassword',
      };
      const result = loginSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects empty password', () => {
      const invalidData = {
        email: 'test@example.com',
        password: '',
      };
      const result = loginSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('forgotPasswordSchema', () => {
    it('validates correct email', () => {
      const result = forgotPasswordSchema.safeParse({ email: 'test@example.com' });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const result = forgotPasswordSchema.safeParse({ email: 'not-an-email' });
      expect(result.success).toBe(false);
    });
  });

  describe('resetPasswordSchema', () => {
    it('validates correct reset data', () => {
      const validData = {
        password: 'NewSecurePass123!',
        confirmPassword: 'NewSecurePass123!',
      };
      const result = resetPasswordSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects mismatched passwords', () => {
      const invalidData = {
        password: 'NewSecurePass123!',
        confirmPassword: 'DifferentPass123!',
      };
      const result = resetPasswordSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects weak password', () => {
      const invalidData = {
        password: 'weak',
        confirmPassword: 'weak',
      };
      const result = resetPasswordSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('profileSchema', () => {
    it('validates complete profile data', () => {
      const validData = {
        anonymous_display_name: 'MysteryUser123',
        introduction: 'Looking for genuine connections',
      };
      const result = profileSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('allows empty introduction', () => {
      const validData = {
        anonymous_display_name: 'MysteryUser123',
        introduction: '',
      };
      const result = profileSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects display name too long', () => {
      const invalidData = {
        anonymous_display_name: 'A'.repeat(51),
        introduction: 'test',
      };
      const result = profileSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects display name with invalid characters', () => {
      const invalidData = {
        anonymous_display_name: 'User@Name',
        introduction: 'test',
      };
      const result = profileSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects introduction too long', () => {
      const invalidData = {
        anonymous_display_name: 'MysteryUser',
        introduction: 'A'.repeat(501),
      };
      const result = profileSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('chatRequestSchema', () => {
    it('validates correct chat request data', () => {
      const validData = {
        match_id: '123e4567-e89b-12d3-a456-426614174000',
        message: 'Hi! Want to chat?',
      };
      const result = chatRequestSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('allows empty message', () => {
      const validData = {
        match_id: '123e4567-e89b-12d3-a456-426614174000',
        message: '',
      };
      const result = chatRequestSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects invalid UUID', () => {
      const invalidData = {
        match_id: 'not-a-uuid',
        message: 'Hi!',
      };
      const result = chatRequestSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects message too long', () => {
      const invalidData = {
        match_id: '123e4567-e89b-12d3-a456-426614174000',
        message: 'A'.repeat(501),
      };
      const result = chatRequestSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('respondToChatRequestSchema', () => {
    it('validates accept action', () => {
      const validData = {
        chat_request_id: '123e4567-e89b-12d3-a456-426614174000',
        action: 'accept',
      };
      const result = respondToChatRequestSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('validates decline action', () => {
      const validData = {
        chat_request_id: '123e4567-e89b-12d3-a456-426614174000',
        action: 'decline',
      };
      const result = respondToChatRequestSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects invalid action', () => {
      const invalidData = {
        chat_request_id: '123e4567-e89b-12d3-a456-426614174000',
        action: 'invalid',
      };
      const result = respondToChatRequestSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('sendMessageSchema', () => {
    it('validates correct message data', () => {
      const validData = {
        conversation_id: '123e4567-e89b-12d3-a456-426614174000',
        content: 'Hello there!',
      };
      const result = sendMessageSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects empty content', () => {
      const invalidData = {
        conversation_id: '123e4567-e89b-12d3-a456-426614174000',
        content: '',
      };
      const result = sendMessageSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects content too long', () => {
      const invalidData = {
        conversation_id: '123e4567-e89b-12d3-a456-426614174000',
        content: 'A'.repeat(4001),
      };
      const result = sendMessageSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('blockSchema', () => {
    it('validates block user data', () => {
      const validData = {
        blocked_id: '123e4567-e89b-12d3-a456-426614174000',
        reason: 'Inappropriate behavior',
      };
      const result = blockSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('allows optional reason', () => {
      const validData = {
        blocked_id: '123e4567-e89b-12d3-a456-426614174000',
      };
      const result = blockSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects missing blocked_id', () => {
      const result = blockSchema.safeParse({ reason: 'test' });
      expect(result.success).toBe(false);
    });
  });

  describe('reportSchema', () => {
    it('validates report data with match_id', () => {
      const validData = {
        reported_id: '123e4567-e89b-12d3-a456-426614174000',
        match_id: '123e4567-e89b-12d3-a456-426614174001',
        category: 'harassment',
        description: 'User sent threatening messages',
      };
      const result = reportSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('validates report data with conversation_id', () => {
      const validData = {
        reported_id: '123e4567-e89b-12d3-a456-426614174000',
        conversation_id: '123e4567-e89b-12d3-a456-426614174001',
        category: 'harassment',
        description: 'User sent threatening messages',
      };
      const result = reportSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects invalid category', () => {
      const invalidData = {
        reported_id: '123e4567-e89b-12d3-a456-426614174000',
        match_id: '123e4567-e89b-12d3-a456-426614174001',
        category: 'invalid_category',
        description: 'test',
      };
      const result = reportSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects missing both match_id and conversation_id', () => {
      const invalidData = {
        reported_id: '123e4567-e89b-12d3-a456-426614174000',
        category: 'harassment',
        description: 'test',
      };
      const result = reportSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('adminActionSchema', () => {
    it('validates admin action with all fields', () => {
      const validData = {
        report_id: '123e4567-e89b-12d3-a456-426614174000',
        action_type: 'warning',
        target_user_id: '123e4567-e89b-12d3-a456-426614174001',
        reason: 'Violation of terms',
        expires_at: '2027-02-15T00:00:00Z',
      };
      const result = adminActionSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('validates admin action without target_user_id', () => {
      const validData = {
        report_id: '123e4567-e89b-12d3-a456-426614174000',
        action_type: 'content_removal',
        reason: 'Inappropriate content',
      };
      const result = adminActionSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects invalid action_type', () => {
      const invalidData = {
        report_id: '123e4567-e89b-12d3-a456-426614174000',
        action_type: 'invalid_action',
        reason: 'test',
      };
      const result = adminActionSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects missing report_id', () => {
      const invalidData = {
        action_type: 'warning',
        reason: 'test',
      };
      const result = adminActionSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects empty reason', () => {
      const invalidData = {
        report_id: '123e4567-e89b-12d3-a456-426614174000',
        action_type: 'warning',
        reason: '',
      };
      const result = adminActionSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('matchingRoundSchema', () => {
    it('validates matching round data', () => {
      const validData = {
        round_number: 1,
      };
      const result = matchingRoundSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects round_number less than 1', () => {
      const invalidData = {
        round_number: 0,
      };
      const result = matchingRoundSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('rejects non-integer round_number', () => {
      const invalidData = {
        round_number: 1.5,
      };
      const result = matchingRoundSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('paginationSchema', () => {
    it('validates default pagination', () => {
      const result = paginationSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.page_size).toBe(20);
        expect(result.data.sort_order).toBe('desc');
      }
    });

    it('validates custom pagination', () => {
      const validData = {
        page: 2,
        page_size: 50,
        sort_by: 'created_at',
        sort_order: 'asc',
      };
      const result = paginationSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(2);
        expect(result.data.page_size).toBe(50);
      }
    });

    it('rejects page less than 1', () => {
      const result = paginationSchema.safeParse({ page: 0 });
      expect(result.success).toBe(false);
    });

    it('rejects page_size greater than 100', () => {
      const result = paginationSchema.safeParse({ page_size: 101 });
      expect(result.success).toBe(false);
    });
  });
});