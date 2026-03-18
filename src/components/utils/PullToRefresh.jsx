import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

export function PullToRefresh({ children }) {
  const queryClient = useQueryClient();
  const [isPulling, setIsPulling] = useState(false);
  const startY = useRef(0);
  const pullDistance = useRef(0);

  useEffect(() => {
    const handleTouchStart = (e) => {
      if (window.scrollY === 0) {
        startY.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e) => {
      if (window.scrollY === 0 && startY.current > 0) {
        const currentY = e.touches[0].clientY;
        pullDistance.current = currentY - startY.current;
        
        if (pullDistance.current > 0 && pullDistance.current < 100) {
          setIsPulling(true);
        }
      }
    };

    const handleTouchEnd = () => {
      if (pullDistance.current > 80) {
        queryClient.invalidateQueries();
        setTimeout(() => setIsPulling(false), 500);
      } else {
        setIsPulling(false);
      }
      startY.current = 0;
      pullDistance.current = 0;
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);
    
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [queryClient]);

  return (
    <>
      {isPulling && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 bg-violet-600 text-white px-4 py-2 rounded-full shadow-lg z-50">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
            <span className="text-sm">Refreshing...</span>
          </div>
        </div>
      )}
      {children}
    </>
  );
}