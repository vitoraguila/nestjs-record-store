import React from 'react';
import { ShoppingCart, User, Mail, Calendar } from 'lucide-react';
import Card from '../atoms/Card';
import Badge from '../atoms/Badge';
import Select from '../atoms/Select';
import { Order } from '../../api/orderApi';

export interface OrderCardProps {
  order: Order;
  onUpdateStatus: (orderId: string, status: string) => void;
}

const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onUpdateStatus,
}) => {
  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'warning' as const;
      case 'confirmed': return 'info' as const;
      case 'shipped': return 'primary' as const;
      case 'delivered': return 'success' as const;
      case 'cancelled': return 'danger' as const;
      default: return 'secondary' as const;
    }
  };

  const statusOptions = [
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  const handleStatusChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onUpdateStatus(order._id, event.target.value);
  };

  return (
    <Card className="w-full">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-gray-500" />
          <span className="font-semibold text-gray-900">Order #{order._id.slice(-6)}</span>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={getStatusVariant(order.status)} size="sm">
            {order.status.toUpperCase()}
          </Badge>
          <Select
            options={statusOptions}
            value={order.status}
            onChange={handleStatusChange}
            className="min-w-[120px] text-sm"
          />
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center gap-2 mb-1">
          <User className="h-4 w-4 text-gray-500" />
          <h4 className="font-medium text-gray-900">{order.customerName}</h4>
        </div>
        <div className="flex items-center gap-2 text-gray-600">
          <Mail className="h-4 w-4 text-gray-500" />
          <span>{order.customerEmail}</span>
        </div>
      </div>

      <div className="mb-4">
        <h5 className="font-medium text-gray-700 mb-2">Items:</h5>
        {order.items.map((item, index) => {
          const record = typeof item.recordId === 'object' ? item.recordId : null;
          return (
            <div key={index} className="flex justify-between py-2 border-b border-gray-100 last:border-b-0">
              <div>
                <span className="font-medium text-gray-900">
                  {record ? `${record.artist} - ${record.album}` : `Record ID: ${item.recordId}`}
                </span>
                <div className="text-sm text-gray-500">Qty: {item.quantity}</div>
              </div>
              <span className="font-medium text-green-600">€{item.price}</span>
            </div>
          );
        })}
      </div>

      <div className="flex justify-between items-center pt-3 border-t border-gray-200">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Calendar className="h-4 w-4" />
          {new Date(order.createdAt).toLocaleDateString()}
        </div>
        <div className="text-lg font-semibold text-gray-900">
          Total: €{order.totalAmount}
        </div>
      </div>
    </Card>
  );
};

export default OrderCard;