import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Produtos } from './produtos';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { Product, ProductCategory } from '../../core/models';

const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p-1',
    name: 'Produto mock',
    price: 10,
    cost: 5,
    minStock: 0,
    currentQty: 10,
    isActive: true,
    categoryId: 'c-1',
  },
];

const MOCK_CATEGORIES: ProductCategory[] = [
  { id: 'c-1', name: 'Categoria mock' },
];

class MockProductService {
  list() {
    return of(MOCK_PRODUCTS);
  }
}

class MockCategoryService {
  list() {
    return of(MOCK_CATEGORIES);
  }
}

describe('Produtos', () => {
  let component: Produtos;
  let fixture: ComponentFixture<Produtos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Produtos],
      providers: [
        { provide: ProductService, useClass: MockProductService },
        { provide: CategoryService, useClass: MockCategoryService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Produtos);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
