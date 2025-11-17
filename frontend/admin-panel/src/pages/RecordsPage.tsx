import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RecordAPI } from '../api/recordApi';
import type { Record, RecordFormData } from '../api/recordApi';
import RecordForm from '../components/organisms/RecordForm';
import RecordGrid from '../components/organisms/RecordGrid';
import RecordList from '../components/organisms/RecordList';
import ViewSwitcher, { ViewMode } from '../components/atoms/ViewSwitcher';
import SearchInput from '../components/molecules/SearchInput';

export default function RecordsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Record | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const { data: recordsData, isLoading } = useQuery({
    queryKey: ['records', page, search],
    queryFn: () =>
      RecordAPI.getRecords({
        page,
        limit: 12,
        artist: search || undefined,
      }),
  });

  const createMutation = useMutation({
    mutationFn: RecordAPI.createRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      setShowForm(false);
      setEditingRecord(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<RecordFormData> }) => RecordAPI.updateRecord(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      setShowForm(false);
      setEditingRecord(null);
    },
  });

  const onSubmit = async (data: RecordFormData) => {
    if (editingRecord) {
      updateMutation.mutate({ id: editingRecord._id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (record: Record) => {
    setEditingRecord(record);
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingRecord(null);
  };

  const handleAddRecord = () => {
    setEditingRecord(null);
    setShowForm(true);
  };

  const handleSearchChange = (query: string) => {
    setSearch(query);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {showForm && (
            <RecordForm
              initialData={
                editingRecord
                  ? {
                      artist: editingRecord.artist,
                      album: editingRecord.album,
                      price: editingRecord.price,
                      qty: editingRecord.qty,
                      format: editingRecord.format,
                      category: editingRecord.category,
                      mbid: editingRecord.mbid,
                    }
                  : undefined
              }
              onSubmit={onSubmit}
              onCancel={handleCancel}
              isSubmitting={createMutation.isPending || updateMutation.isPending}
              title={editingRecord ? 'Edit Record' : 'Add New Record'}
            />
          )}

          <div className="space-y-4">
            <div className="flex justify-between items-end gap-4">
              <div className="w-full max-w-md">
                <SearchInput
                  value={search}
                  onChange={e => handleSearchChange(e.target.value)}
                  placeholder="Search by artist name..."
                  showClearButton={!!search}
                  onClear={() => handleSearchChange('')}
                />
              </div>
              <ViewSwitcher viewMode={viewMode} onViewModeChange={setViewMode} />
            </div>

            {viewMode === 'grid' ? (
              <RecordGrid
                records={recordsData?.data || []}
                totalRecords={recordsData?.total || 0}
                currentPage={page}
                totalPages={recordsData?.totalPages || 1}
                onPageChange={setPage}
                onAddRecord={handleAddRecord}
                onEditRecord={handleEdit}
                isLoading={isLoading}
                editingRecordId={editingRecord?._id}
              />
            ) : (
              <RecordList
                records={recordsData?.data || []}
                totalRecords={recordsData?.total || 0}
                currentPage={page}
                totalPages={recordsData?.totalPages || 1}
                onPageChange={setPage}
                onAddRecord={handleAddRecord}
                onEditRecord={handleEdit}
                isLoading={isLoading}
                editingRecordId={editingRecord?._id}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
