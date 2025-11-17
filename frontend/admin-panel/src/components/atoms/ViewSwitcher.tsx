import React from 'react';
import { Grid, List } from 'lucide-react';
import Button from './Button';

export type ViewMode = 'grid' | 'list';

interface ViewSwitcherProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  className?: string;
}

const ViewSwitcher: React.FC<ViewSwitcherProps> = ({
  viewMode,
  onViewModeChange,
  className = '',
}) => {
  return (
    <div className={`flex border border-gray-200 rounded-lg overflow-hidden ${className}`}>
      <Button
        variant={viewMode === 'grid' ? 'primary' : 'secondary'}
        icon={Grid}
        onClick={() => onViewModeChange('grid')}
        className={`rounded-none border-none ${viewMode === 'grid' ? '' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
        size="sm"
      >
        Grid
      </Button>
      <Button
        variant={viewMode === 'list' ? 'primary' : 'secondary'}
        icon={List}
        onClick={() => onViewModeChange('list')}
        className={`rounded-none border-none border-l border-gray-200 ${viewMode === 'list' ? '' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
        size="sm"
      >
        List
      </Button>
    </div>
  );
};

export default ViewSwitcher;