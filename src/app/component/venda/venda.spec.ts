import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Venda } from './venda';
import { OrderService } from '../../core/services/order.service';
import { Order } from '../../core/models';

const MOCK_ORDERS: Order[] = [
  {
    id: 'order-1',
    number: 1010,
    customerId: 'customer-1',
    status: 'PAID',
    total: 1200,
    paymentMethod: 'PIX',
    dueDate: null,
    createdAt: '2024-11-02T12:00:00.000Z',
    updatedAt: '2024-11-02T12:00:00.000Z',
    customer: {
      id: 'customer-1',
      name: 'Cliente Mock',
      document: '12345678900',
      createdAt: '2024-11-01T12:00:00.000Z',
      updatedAt: '2024-11-01T12:00:00.000Z',
    },
    items: [],
  },
];

class MockOrderService {
  list() {
    return of(MOCK_ORDERS);
  }

  findOne(id: string) {
    const order = MOCK_ORDERS.find((o) => o.id === id) ?? MOCK_ORDERS[0];
    return of(order);
  }
}

describe('Venda', () => {
  let component: Venda;
  let fixture: ComponentFixture<Venda>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Venda],
      providers: [{ provide: OrderService, useClass: MockOrderService }],
    }).compileComponents();

    fixture = TestBed.createComponent(Venda);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
