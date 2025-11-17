import React from 'react';
import { Edit2 } from 'lucide-react';
import Card from '../atoms/Card';
import Button from '../atoms/Button';
import Badge from '../atoms/Badge';
import { Record } from '../../api/recordApi';

export interface RecordCardProps {
  record: Record;
  onEdit: (record: Record) => void;
  isEditing?: boolean;
}

const RecordCard: React.FC<RecordCardProps> = ({
  record,
  onEdit,
  isEditing = false,
}) => {
  const formatBadgeVariant = (format: string) => {
    switch (format.toLowerCase()) {
      case 'vinyl': return 'primary' as const;
      case 'cd': return 'secondary' as const;
      case 'cassette': return 'warning' as const;
      case 'digital': return 'info' as const;
      default: return 'secondary' as const;
    }
  };

  const categoryBadgeVariant = (category: string) => {
    switch (category.toLowerCase()) {
      case 'rock': return 'danger' as const;
      case 'pop': return 'success' as const;
      case 'jazz': return 'warning' as const;
      case 'classical': return 'info' as const;
      default: return 'secondary' as const;
    }
  };

  return (
    <Card hover className="w-full">
      <div className="flex justify-between items-start mb-4">
        <Badge variant={formatBadgeVariant(record.format)} size="sm">
          {record.format}
        </Badge>
        <Button
          variant="warning"
          size="sm"
          icon={Edit2}
          onClick={() => onEdit(record)}
          disabled={isEditing}
        >
          Edit
        </Button>
      </div>
      
      <div className="mb-4">
        <h4 className="text-lg font-semibold text-gray-900 mb-1">{record.album}</h4>
        <p className="text-gray-600">{record.artist}</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-4 text-sm">
        <span className="font-medium text-green-600">€{record.price}</span>
        <Badge variant={categoryBadgeVariant(record.category)} size="sm">
          {record.category}
        </Badge>
        <span className="text-gray-500">Qty: {record.qty}</span>
      </div>

      {record.tracklist && record.tracklist.length > 0 && (
        <div className="bg-green-50 p-3 rounded-md">
          <small className="text-green-600 font-medium">
            {record.tracklist.length} tracks from MusicBrainz
          </small>
        </div>
      )}
    </Card>
  );
};

export default RecordCard;