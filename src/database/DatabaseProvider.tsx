import React from 'react';
import { DatabaseProvider as WatermelonDBProvider } from '@nozbe/watermelondb/react';
import { database } from './index';

interface Props {
  children: React.ReactNode;
}

export function DatabaseProvider({ children }: Props) {
  return (
    <WatermelonDBProvider database={database}>
      {children}
    </WatermelonDBProvider>
  );
}
