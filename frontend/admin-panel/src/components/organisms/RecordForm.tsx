import React from 'react';
import { useForm } from 'react-hook-form';
import { Save, X } from 'lucide-react';
import Card from '../atoms/Card';
import Button from '../atoms/Button';
import Input from '../atoms/Input';
import Select from '../atoms/Select';
import { RecordFormData } from '../../api/recordApi';

export interface RecordFormProps {
  initialData?: Partial<RecordFormData>;
  onSubmit: (data: RecordFormData) => Promise<void>;
  onCancel: () => void;
  isSubmitting?: boolean;
  title?: string;
}

const RecordForm: React.FC<RecordFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isSubmitting = false,
  title = 'Add New Record',
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<RecordFormData>({
    defaultValues: initialData,
  });

  const formatOptions = [
    { value: 'Vinyl', label: 'Vinyl' },
    { value: 'CD', label: 'CD' },
    { value: 'Cassette', label: 'Cassette' },
    { value: 'Digital', label: 'Digital' },
  ];

  const categoryOptions = [
    { value: 'Rock', label: 'Rock' },
    { value: 'Pop', label: 'Pop' },
    { value: 'Jazz', label: 'Jazz' },
    { value: 'Indie', label: 'Indie' },
    { value: 'Alternative', label: 'Alternative' },
    { value: 'Classical', label: 'Classical' },
    { value: 'Hip-Hop', label: 'Hip-Hop' },
  ];

  const mbid = watch('mbid');

  const onSubmitForm = async (data: RecordFormData) => {
    await onSubmit(data);
  };

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-semibold text-gray-900">{title}</h3>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={X}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="Artist"
            {...register('artist', { required: 'Artist is required' })}
            error={errors.artist?.message}
            placeholder="Enter artist name"
          />

          <Input
            label="Album"
            {...register('album', { required: 'Album is required' })}
            error={errors.album?.message}
            placeholder="Enter album title"
          />

          <Input
            label="Price"
            type="number"
            step="0.01"
            {...register('price', {
              required: 'Price is required',
              min: { value: 0, message: 'Price must be positive' },
            })}
            error={errors.price?.message}
            placeholder="0.00"
          />

          <Input
            label="Quantity"
            type="number"
            {...register('qty', {
              required: 'Quantity is required',
              min: { value: 0, message: 'Quantity must be positive' },
            })}
            error={errors.qty?.message}
            placeholder="0"
          />

          <Select
            label="Format"
            options={formatOptions}
            placeholder="Select format"
            {...register('format', { required: 'Format is required' })}
            error={errors.format?.message}
          />

          <Select
            label="Category"
            options={categoryOptions}
            placeholder="Select category"
            {...register('category', { required: 'Category is required' })}
            error={errors.category?.message}
          />
        </div>

        <div className="w-full">
          <Input
            label="MusicBrainz ID (MBID)"
            {...register('mbid')}
            error={errors.mbid?.message}
            placeholder="Enter MusicBrainz release ID (optional)"
            helpText={
              mbid
                ? "✅ Will fetch tracklist from MusicBrainz when saving"
                : "Optional: Provide MBID to automatically populate track listings"
            }
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            icon={Save}
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : 'Save Record'}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default RecordForm;