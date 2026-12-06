import React from 'react';
import { UserAccount } from '../types';
import { AuthPortal } from './auth/AuthPortal';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: UserAccount) => void;
  initialMode?: 'login' | 'signup';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
}) => {
  if (!isOpen) return null;

  return (
    <AuthPortal
      isGate={false}
      initialMode={initialMode}
      onClose={onClose}
      onSuccess={(user) => {
        onSuccess(user);
        onClose();
      }}
    />
  );
};
