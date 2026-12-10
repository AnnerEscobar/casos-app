import { authGuard } from './auth/auth-guards/auth.guard';
import { Routes } from '@angular/router';

export const routes: Routes = [

  {
    path: 'login',
    title: 'Iniciar sesión',
    loadComponent: () => import('./auth/pages/login/auth.component')
  },
  {
    path: 'register',
    title: 'Registro',
    canActivate: [authGuard],
    loadComponent: () => import('./auth/pages/register/register.component')
  },

  {
    path: 'casos',
    canActivate: [authGuard],
    loadComponent: () => import('./casos/dashboard-case.component'),
    children: [
      {
        path: 'turistas/registrar', title: 'Registrar caso de turistas',
        loadComponent: () => import('./turistas/registro-turista.component')
      },
      {
        path: 'turistas/:id/seguimiento', title: 'Seguimiento de turistas',
        loadComponent: () => import('./turistas/seguimiento-turista.component')
      },
      {
        path: 'turistas/:id', title: 'Expediente de turistas',
        loadComponent: () => import('./turistas/detalle-turista.component')
      },
      {
        path: 'turistas', title: 'Mis expedientes de turistas',
        loadComponent: () => import('./turistas/expedientes-turista.component')
      },
      {
        path: 'add-case-alerta',
        title: 'Alerta Alba-Keneth',
        loadComponent: () => import('./casos/pages/add-case-alerta/add-case-alerta.component')
      },
      {
        path: 'add-case-maltrato',
        title: 'Maltrato',
        loadComponent: () => import('./casos/pages/add-case-maltrato/add-case-maltrato.component')
      },
      {
        path: 'add-case-conflicto',
        title: 'Conflicto',
        loadComponent: () => import('./casos/pages/add-case-conflicto/add-case-conflicto.component')
      },
      {
        path: 'seguimientos',
        title: 'Agregar seguimiento',
        loadComponent: () => import('./seguimientos/seguimiento-comun/seguimiento-comun.component')
      },
      {
        path: 'seguimiento-alerta',
        title: 'Seguimiento Alerta',
        loadComponent: () => import('./seguimientos/seguimiento-alerta/seguimiento-alerta.component')
      },
      {
        path: 'seguimiento-maltrato',
        title: 'Seguimiento Maltrato',
        loadComponent: () => import('./seguimientos/seguimiento-maltrato/seguimiento-maltrato.component')
      },
      {
        path: 'seguimiento-conflicto',
        title: 'Seguimiento Conflicto',
        loadComponent: () => import('./seguimientos/seguimiento-conflicto/seguimiento-conflicto.component')
      },
      {
        path: 'estadisticas',
        title: 'Estadisticas',
        loadComponent: () => import('./dashboard/estadistics/estadistics.component')
      },
      {
        path: 'Busquedas',
        title: 'Busquedas',
        loadComponent: () => import('./busquedas/search-profile/search-profile.component')
      },
      {
        path: 'busqueda-avanzada',
        title: 'Busqueda Avanzada',
        loadComponent: () => import('./busquedas/busqueda-avanzada/busqueda-avanzada.component')
      },
      {
        path: 'caratulas',
        title: 'Generar Caratula',
        loadComponent: () => import('./caratulas/generar-caratula/generar-caratula.component')
      },
      {
        path: 'pendientes',
        title: 'Pendientes',
        loadComponent: () => import('./caratulas/pendientes-caratula/pendientes-caratula.component')
      },
      {
        path: 'profile',
        title: 'Perfil',
        loadComponent: () => import('./busquedas/profile/profile.component')
      },
      {
        path: 'crear-informe',
        title: 'Crear Informe',
        loadComponent: () => import('./informes/crear-informe/crear-informe.component').then(m => m.CrearInformeComponent)
      },
      {
        path: 'pendientes-informe',
        title: 'Pendientes de Registro',
        loadComponent: () => import('./informes/pendientes-informe/pendientes-informe.component').then(m => m.PendientesInformeComponent)
      },
      {
        path: '', redirectTo: 'estadisticas', pathMatch: 'full'
      }
    ]
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard/dashboard-principal.component'),
    children: [
      {
        path: '',
        redirectTo: 'estadisticas',
        pathMatch: 'full',
      },

    ]
  },
  {
    path: 'settings',
    loadComponent: () => import('./shared/settings/settings.component'),
  },
  {
    path: 'change-password',
    loadComponent: () => import('./auth/pages/change-password/change-password.component')
  },
  {
    path: 'recover-password',
    loadComponent: () => import('./auth/pages/recover-password/recover-password.component')
  },

  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  }


];
