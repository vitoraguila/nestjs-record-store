import React from 'react';
import { Plus } from 'lucide-react';
import Button from '../atoms/Button';
import LoadingSpinner from '../atoms/LoadingSpinner';
import OrderCard from '../molecules/OrderCard';
import Pagination from '../molecules/Pagination';
import { Order } from '../../api/orderApi';

export interface OrderGridProps {
  orders: Order[];
  totalOrders: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onAddOrder: () => void;
  onUpdateOrderStatus: (orderId: string, status: string) => void;
  isLoading?: boolean;
}

const OrderGrid: React.FC<OrderGridProps> = ({
  orders,
  totalOrders,
  currentPage,
  totalPages,
  onPageChange,
  onAddOrder,
  onUpdateOrderStatus,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <LoadingSpinner size="lg" />
        <span className="ml-3 text-lg text-gray-600">Loading orders...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Orders Management</h2>
        <Button variant="primary" icon={Plus} onClick={onAddOrder}>
          Create New Order
        </Button>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">No orders available.</div>
          <Button variant="primary" icon={Plus} onClick={onAddOrder}>
            Create Your First Order
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {orders.map(order => (
              <OrderCard key={order._id} order={order} onUpdateStatus={onUpdateOrderStatus} />
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalOrders}
            itemsPerPage={10}
            onPageChange={onPageChange}
          />
        </>
      )}
    </div>
  );
};

export default OrderGrid;
