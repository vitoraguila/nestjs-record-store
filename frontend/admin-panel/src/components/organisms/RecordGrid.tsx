import React from 'react';
import { Plus } from 'lucide-react';
import Button from '../atoms/Button';
import LoadingSpinner from '../atoms/LoadingSpinner';
import RecordCard from '../molecules/RecordCard';
import Pagination from '../molecules/Pagination';
import { Record } from '../../api/recordApi';

export interface RecordGridProps {
  records: Record[];
  totalRecords: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onAddRecord: () => void;
  onEditRecord: (record: Record) => void;
  isLoading?: boolean;
  editingRecordId?: string;
}

const RecordGrid: React.FC<RecordGridProps> = ({
  records,
  totalRecords,
  currentPage,
  totalPages,
  onPageChange,
  onAddRecord,
  onEditRecord,
  isLoading = false,
  editingRecordId,
}) => {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <LoadingSpinner size="lg" />
        <span className="ml-3 text-lg text-gray-600">Loading records...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Records Management</h2>
        <Button variant="primary" icon={Plus} onClick={onAddRecord}>
          Add New Record
        </Button>
      </div>

      {records.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">No records available.</div>
          <Button variant="primary" icon={Plus} onClick={onAddRecord}>
            Add Your First Record
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {records.map(record => (
              <RecordCard
                key={record._id}
                record={record}
                onEdit={onEditRecord}
                isEditing={editingRecordId === record._id}
              />
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalRecords}
            itemsPerPage={12}
            onPageChange={onPageChange}
          />
        </>
      )}
    </div>
  );
};

export default RecordGrid;
