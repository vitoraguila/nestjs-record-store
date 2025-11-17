import React from 'react';
import { Edit, Music, Euro, Package, Tag } from 'lucide-react';
import Button from '../atoms/Button';
import Badge from '../atoms/Badge';
import Card from '../atoms/Card';
import { Record } from '../../api/recordApi';

interface RecordListItemProps {
  record: Record;
  onEdit: (record: Record) => void;
  isEditing?: boolean;
}

const RecordListItem: React.FC<RecordListItemProps> = ({ record, onEdit, isEditing = false }) => {
  const formatBadgeVariant = (format: string) => {
    switch (format.toLowerCase()) {
      case 'vinyl':
        return 'success';
      case 'cd':
        return 'info';
      case 'cassette':
        return 'warning';
      case 'digital':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  const categoryBadgeVariant = (category: string) => {
    switch (category.toLowerCase()) {
      case 'rock':
        return 'danger';
      case 'pop':
        return 'info';
      case 'jazz':
        return 'warning';
      case 'indie':
        return 'success';
      case 'alternative':
        return 'secondary';
      case 'classical':
        return 'info';
      case 'hip-hop':
        return 'danger';
      default:
        return 'secondary';
    }
  };

  return (
    <Card className={`transition-all duration-200 hover:shadow-md ${isEditing ? 'ring-2 ring-blue-500' : ''}`}>
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center space-x-4 flex-1 min-w-0">
          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Music className="w-6 h-6 text-white" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 mr-4">
                <h3 className="text-lg font-semibold text-gray-900 truncate">{record.album}</h3>
                <p className="text-sm text-gray-600 truncate">by {record.artist}</p>

                <div className="flex flex-wrap gap-2 mt-2">
                  <Badge variant={formatBadgeVariant(record.format)}>{record.format}</Badge>
                  <Badge variant={categoryBadgeVariant(record.category)}>{record.category}</Badge>
                </div>
              </div>

              <div className="flex-shrink-0 text-right">
                <div className="flex items-center text-green-600 font-semibold mb-1">
                  <Euro className="w-4 h-4 mr-1" />€{record.price}
                </div>
                <div className="flex items-center text-gray-500 text-sm">
                  <Package className="w-4 h-4 mr-1" />
                  {record.qty} in stock
                </div>
                {record.mbid && (
                  <div className="flex items-center text-gray-400 text-xs mt-1">
                    <Tag className="w-3 h-3 mr-1" />
                    {record.mbid.slice(0, 8)}...
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-shrink-0 ml-4">
          <Button
            variant="secondary"
            size="sm"
            icon={Edit}
            onClick={() => onEdit(record)}
            disabled={isEditing}
            className="whitespace-nowrap"
          >
            Edit
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default RecordListItem;
