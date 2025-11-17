import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { OrderAPI } from '../api/orderApi';
import type { CreateOrderData } from '../api/orderApi';
import OrderForm from '../components/organisms/OrderForm';
import OrderList from '../components/organisms/OrderList';
import OrderGrid from '../components/organisms/OrderGrid';
import ViewSwitcher, { ViewMode } from '../components/atoms/ViewSwitcher';

export default function OrdersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  const { data: ordersData, isLoading } = useQuery({
    queryKey: ['orders', page],
    queryFn: () => OrderAPI.getOrders({ page, limit: 10 }),
  });

  const createMutation = useMutation({
    mutationFn: OrderAPI.createOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setShowForm(false);
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => OrderAPI.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const onSubmit = async (data: CreateOrderData) => {
    createMutation.mutate(data);
  };

  const handleCancel = () => {
    setShowForm(false);
  };

  const handleAddOrder = () => {
    setShowForm(true);
  };

  const handleUpdateOrderStatus = (orderId: string, status: string) => {
    updateStatusMutation.mutate({ id: orderId, status });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {showForm && (
            <OrderForm onSubmit={onSubmit} onCancel={handleCancel} isSubmitting={createMutation.isPending} />
          )}

          <div className="space-y-4">
            <div className="flex justify-end">
              <ViewSwitcher viewMode={viewMode} onViewModeChange={setViewMode} />
            </div>

            {viewMode === 'list' ? (
              <OrderList
                orders={ordersData?.data || []}
                totalOrders={ordersData?.total || 0}
                currentPage={page}
                totalPages={ordersData?.totalPages || 1}
                onPageChange={setPage}
                onAddOrder={handleAddOrder}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                isLoading={isLoading}
              />
            ) : (
              <OrderGrid
                orders={ordersData?.data || []}
                totalOrders={ordersData?.total || 0}
                currentPage={page}
                totalPages={ordersData?.totalPages || 1}
                onPageChange={setPage}
                onAddOrder={handleAddOrder}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                isLoading={isLoading}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
