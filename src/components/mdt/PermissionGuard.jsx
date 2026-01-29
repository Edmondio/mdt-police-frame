import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function PermissionGuard({ children, requiredPermission, requiredPole, requiredDivision }) {
  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  if (!currentUser) return null;

  // Check pole
  if (requiredPole && !requiredPole.includes(currentUser.pole)) {
    return null;
  }

  // Check division (for police)
  if (requiredDivision && currentUser.pole === 'POLICE') {
    if (!requiredDivision.includes(currentUser.division_police)) {
      return null;
    }
  }

  // Check permission
  if (requiredPermission && currentUser.pole === 'POLICE') {
    const hasPermission = currentUser.permissions?.[requiredPermission];
    if (!hasPermission) {
      return null;
    }
  }

  return <>{children}</>;
}