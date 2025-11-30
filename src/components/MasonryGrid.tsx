'use client';

import { useEffect, useState, useRef } from 'react';

interface MasonryGridProps {
  children: React.ReactNode[];
  columns?: number;
  gap?: number;
}

export default function MasonryGrid({
  children,
  columns: defaultColumns = 3,
  gap = 16,
}: MasonryGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(defaultColumns);

  useEffect(() => {
    const updateColumns = () => {
      const width = window.innerWidth;
      if (width < 640) {
        setColumns(1);
      } else if (width < 1024) {
        setColumns(2);
      } else if (width < 1536) {
        setColumns(3);
      } else {
        setColumns(4);
      }
    };

    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  // Distribute children into columns
  const columnArrays: React.ReactNode[][] = Array.from(
    { length: columns },
    () => []
  );

  children.forEach((child, index) => {
    columnArrays[index % columns].push(child);
  });

  return (
    <div
      ref={containerRef}
      className="flex"
      style={{ gap: `${gap}px` }}
    >
      {columnArrays.map((column, columnIndex) => (
        <div
          key={columnIndex}
          className="flex-1 flex flex-col"
          style={{ gap: `${gap}px` }}
        >
          {column.map((child, itemIndex) => (
            <div key={itemIndex}>{child}</div>
          ))}
        </div>
      ))}
    </div>
  );
}
