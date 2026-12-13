import type { ReactNode } from 'react';

interface MobileAppShellProps {
  children: ReactNode;
  stageClassName?: string;
  screenClassName?: string;
}

export function MobileAppShell({
  children,
  stageClassName = 'mobile-desktop-stage',
  screenClassName = '',
}: MobileAppShellProps) {
  return (
    <div
      className={`min-h-dvh w-full flex items-stretch sm:items-center justify-center sm:py-4 sm:px-4 ${stageClassName}`}
    >
      <div
        data-testid="mobile-app-shell"
        className={`mobile-screen-frame relative w-full sm:w-[412px] sm:max-w-[430px] h-dvh sm:h-[min(860px,calc(100dvh-32px))] sm:rounded-[36px] overflow-hidden flex flex-col ${screenClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
