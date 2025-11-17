import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Save, X, Plus, Trash2, User, ShoppingCart } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import Card from '../atoms/Card';
import Button from '../atoms/Button';
import Input from '../atoms/Input';
import Select from '../atoms/Select';
import { CreateOrderData } from '../../api/orderApi';
import { RecordAPI } from '../../api/recordApi';

export interface OrderFormProps {
  onSubmit: (data: CreateOrderData) => Promise<void>;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const OrderForm: React.FC<OrderFormProps> = ({ onSubmit, onCancel, isSubmitting = false }) => {
  const [recordSearchQuery, setRecordSearchQuery] = useState('');

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateOrderData>({
    defaultValues: {
      customerName: '',
      customerEmail: '',
      items: [{ recordId: '', quantity: 1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const { data: recordsData, isLoading: isLoadingRecords } = useQuery({
    queryKey: ['records', { q: recordSearchQuery, limit: 50 }],
    queryFn: () => RecordAPI.getRecords({ q: recordSearchQuery, limit: 50 }),
    enabled: recordSearchQuery.length > 0,
  });

  const getRecordOptions = () => {
    if (!recordsData?.data) return [];

    return recordsData.data.map(record => ({
      value: record._id,
      label: `${record.artist} - ${record.album} (${record.format}) - €${record.price}`,
      disabled: record.qty === 0,
    }));
  };

  const addItem = () => {
    append({ recordId: '', quantity: 1 });
  };

  const removeItem = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    }
  };

  const onSubmitForm = async (data: CreateOrderData) => {
    const validItems = data.items.filter(item => item.recordId && item.quantity > 0);
    if (validItems.length === 0) {
      alert('Please add at least one valid item to the order');
      return;
    }

    await onSubmit({
      ...data,
      items: validItems,
    });
  };

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-semibold text-gray-900">Create New Order</h3>
          <Button type="button" variant="secondary" size="sm" icon={X} onClick={onCancel}>
            Cancel
          </Button>
        </div>

        <div className="pb-4 border-b border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <User className="h-5 w-5 text-gray-500" />
            <h4 className="text-lg font-medium text-gray-900">Customer Information</h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Customer Name"
              {...register('customerName', { required: 'Customer name is required' })}
              error={errors.customerName?.message}
              placeholder="Enter customer name"
            />

            <Input
              label="Customer Email"
              type="email"
              {...register('customerEmail', {
                required: 'Customer email is required',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Please enter a valid email address',
                },
              })}
              error={errors.customerEmail?.message}
              placeholder="customer@example.com"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-gray-500" />
              <h4 className="text-lg font-medium text-gray-900">Order Items</h4>
            </div>
            <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={addItem}>
              Add Item
            </Button>
          </div>

          <div className="mb-4">
            <Input
              label="Search Records"
              value={recordSearchQuery}
              onChange={e => setRecordSearchQuery(e.target.value)}
              placeholder="Type to search for records..."
              helpText="Search by artist or album name to find records"
            />
          </div>

          {fields.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No items in order. Click "Add Item" to get started.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {fields.map((field, index) => (
                <div key={field.id} className="bg-gray-50 p-4 rounded-lg border">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
                    <div className="lg:col-span-2">
                      <Select
                        label="Record"
                        options={getRecordOptions()}
                        placeholder={
                          isLoadingRecords
                            ? 'Loading records...'
                            : recordSearchQuery.length === 0
                              ? 'Type in search box to find records'
                              : 'Select a record'
                        }
                        {...register(`items.${index}.recordId`, {
                          required: 'Please select a record',
                        })}
                        error={errors.items?.[index]?.recordId?.message}
                        disabled={isLoadingRecords || recordSearchQuery.length === 0}
                      />
                    </div>

                    <div className="flex gap-2 items-end">
                      <div className="flex-1">
                        <Input
                          label="Quantity"
                          type="number"
                          min="1"
                          {...register(`items.${index}.quantity`, {
                            required: 'Quantity is required',
                            min: { value: 1, message: 'Quantity must be at least 1' },
                          })}
                          error={errors.items?.[index]?.quantity?.message}
                          placeholder="1"
                        />
                      </div>

                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          icon={Trash2}
                          onClick={() => removeItem(index)}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={isSubmitting} disabled={isSubmitting}>
            {isSubmitting ? 'Creating Order...' : 'Create Order'}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default OrderForm;
