import React from 'react';
import { Icon } from './Icon';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) {
    return null;
  }

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav className="flex items-center justify-center space-x-2 mt-8" aria-label="Paginación">
      <button
        onClick={handlePrevious}
        disabled={currentPage === 1}
        className="px-3 py-2 bg-surface rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/20 transition-colors"
        aria-label="Página anterior"
      >
        <Icon name="chevron-left" className="w-5 h-5" />
      </button>

      {pageNumbers.map(number => (
        <button
          key={number}
          onClick={() => onPageChange(number)}
          className={`px-4 py-2 rounded-md transition-colors text-sm font-medium ${
            currentPage === number
              ? 'bg-primary text-white shadow'
              : 'bg-surface hover:bg-primary/20'
          }`}
          aria-current={currentPage === number ? 'page' : undefined}
        >
          {number}
        </button>
      ))}

      <button
        onClick={handleNext}
        disabled={currentPage === totalPages}
        className="px-3 py-2 bg-surface rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/20 transition-colors"
        aria-label="Página siguiente"
      >
        <Icon name="chevron-right" className="w-5 h-5" />
      </button>
    </nav>
  );
};
