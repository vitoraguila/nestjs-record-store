import { IsString, IsEmail, IsArray, ValidateNested, ArrayMinSize, IsNumber, IsPositive, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class OrderItemDTO {
  @ApiProperty({
    description: 'Record ID',
    example: '507f1f77bcf86cd799439011',
  })
  @IsString()
  recordId: string;

  @ApiProperty({ description: 'Quantity to order', example: 2 })
  @IsNumber()
  @IsPositive()
  @Min(1)
  @Type(() => Number)
  quantity: number;
}

export class CreateOrderRequestDTO {
  @ApiProperty({ description: 'Customer name', example: 'John Doe' })
  @IsString()
  customerName: string;

  @ApiProperty({ description: 'Customer email', example: 'john@example.com' })
  @IsEmail()
  customerEmail: string;

  @ApiProperty({
    description: 'Order items',
    type: [OrderItemDTO],
    example: [{ recordId: '507f1f77bcf86cd799439011', quantity: 2 }],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDTO)
  items: OrderItemDTO[];
}
