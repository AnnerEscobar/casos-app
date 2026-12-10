import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { FormBuilder } from '@angular/forms';
import { camposHecho, camposVictima, grupoCampos, normalizarBusqueda } from './turistas.forms';
import { DEPARTAMENTOS, MUNICIPIOS, PAISES } from './catalogos-turista';
import { CamposTuristaComponent } from './campos-turista.component';

describe('Catálogos de Turistas', () => {
  it('permite escribir y seleccionar departamento y municipio desde las listas', async () => {
    await TestBed.configureTestingModule({ imports: [CamposTuristaComponent], providers: [provideNoopAnimations()] }).compileComponents();
    const fixture = TestBed.createComponent(CamposTuristaComponent);
    fixture.componentInstance.form = grupoCampos(new FormBuilder(), camposHecho);
    fixture.componentInstance.campos = camposHecho;
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const departamento = await loader.getHarness(MatAutocompleteHarness.with({ selector: '[data-campo="departamento"]' }));
    const municipio = await loader.getHarness(MatAutocompleteHarness.with({ selector: '[data-campo="municipio"]' }));
    await departamento.enterText('pete');
    await departamento.selectOption({ text: 'Petén' });
    await municipio.enterText('chal');
    await municipio.selectOption({ text: 'El Chal' });
    expect(fixture.componentInstance.form.get('municipio')!.value).toBe('El Chal');
    await departamento.clear();
    await departamento.enterText('guate');
    await departamento.selectOption({ text: 'Guatemala' });
    expect(await municipio.getValue()).toBe('');
    await municipio.enterText('mix');
    await municipio.selectOption({ text: 'Mixco' });
    expect(fixture.componentInstance.form.get('municipio')!.value).toBe('Mixco');
  });
  it('envía coordenadas como números al escribir y deja vacíos como null', async () => {
    await TestBed.configureTestingModule({ imports: [CamposTuristaComponent], providers: [provideNoopAnimations()] }).compileComponents();
    const fixture = TestBed.createComponent(CamposTuristaComponent);
    fixture.componentInstance.form = grupoCampos(new FormBuilder(), camposHecho);
    fixture.componentInstance.campos = camposHecho;
    fixture.detectChanges();
    const inputs = fixture.nativeElement.querySelectorAll('input[type="number"]');
    inputs[0].value = '14.733010'; inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = '-91.224522'; inputs[1].dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.form.get('latitud')!.value).toBe(14.733010);
    expect(fixture.componentInstance.form.get('longitud')!.value).toBe(-91.224522);
    inputs[0].value = ''; inputs[0].dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.form.get('latitud')!.value).toBeNull();
  });
  it('incluye 22 departamentos y 340 municipios sin lagos ni Belice', () => {
    expect(DEPARTAMENTOS.length).toBe(22);
    expect(Object.values(MUNICIPIOS).flat().length).toBe(340);
    expect(DEPARTAMENTOS).not.toContain('Belice');
    expect(MUNICIPIOS['Petén']).toContain('El Chal');
    expect(PAISES).toContain('Canadá');
  });
  it('limpia el municipio al cambiar departamento y valida la combinación', () => {
    const form = grupoCampos(new FormBuilder(), camposHecho);
    form.patchValue({ departamento: 'Guatemala', municipio: 'Mixco' });
    expect(form.get('municipio')!.valid).toBeTrue();
    form.get('departamento')!.setValue('Petén');
    expect(form.get('municipio')!.value).toBe('');
    form.get('municipio')!.setValue('Mixco');
    expect(form.get('municipio')!.hasError('catalogo')).toBeTrue();
    form.get('municipio')!.setValue('El Chal');
    expect(form.get('municipio')!.valid).toBeTrue();
  });
  it('busca sin tildes y mantiene independientes los países y la nacionalidad', () => {
    const component = new CamposTuristaComponent();
    component.campos = camposVictima;
    component.form = grupoCampos(new FormBuilder(), camposVictima);
    component.form.patchValue({ paisOrigen: 'cana', paisResidencia: 'México', nacionalidad: 'Canadiense' });
    expect(component.resultados(camposVictima.find(c => c.key === 'paisOrigen')!)).toEqual(['Canadá']);
    component.form.get('paisOrigen')!.setValue('Canadá');
    expect(component.form.get('paisResidencia')!.value).toBe('México');
    expect(component.form.get('nacionalidad')!.value).toBe('Canadiense');
    expect(component.form.get('correo')!.valid).toBeTrue();
    expect(normalizarBusqueda(' PETÉN ')).toBe('peten');
  });
  it('permite nacionalidades no catalogadas y rechaza países mal escritos', () => {
    const form = grupoCampos(new FormBuilder(), camposVictima);
    form.patchValue({ nacionalidad: 'Otra nacionalidad documentada', paisOrigen: 'No es un país' });
    expect(form.get('nacionalidad')!.valid).toBeTrue();
    expect(form.get('paisOrigen')!.hasError('catalogo')).toBeTrue();
    form.get('paisOrigen')!.setValue('');
    expect(form.get('paisOrigen')!.valid).toBeTrue();
  });
});
