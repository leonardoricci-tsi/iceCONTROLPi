import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Categoria } from './categoria';
import { CategoryService } from '../../core/services/category.service';
import { ProductCategory } from '../../core/models';

class MockCategoryService {
  list() {
    return of<ProductCategory[]>([]);
  }

  create(payload: { name: string }) {
    return of<ProductCategory>({ id: 'new-id', name: payload.name });
  }

  remove() {
    return of({ deleted: true });
  }
}

describe('Categoria', () => {
  let component: Categoria;
  let fixture: ComponentFixture<Categoria>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Categoria],
      providers: [{ provide: CategoryService, useClass: MockCategoryService }],
    }).compileComponents();

    fixture = TestBed.createComponent(Categoria);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
