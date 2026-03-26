import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/auth',
    name: 'auth',
    redirect: '/auth/login',
    component: () => import('@/views/AuthView.vue'),
    children: [
      {
        path: '/auth/signup',
        name:'signup',
        component: () => import('@/views/SignupView.vue')
      },
      {
        path: '/auth/login',
        name: 'login',
        component: () => import('@/views/LoginView.vue')
      },
      {
        path: '/auth/reset',
        name: 'reset',
        component: () => import('@/views/ResetView.vue')
      }
    ]
  },
  {
    path: '/main',
    name:'main',
    component: () => import('@/views/FileSystemView.vue')
  },

  {
    path: '/media',
    name: 'media',
    component: () => import('@/views/MediaView.vue')
  },

  {
    path: '/trash',
    name: 'trash',
    component: () => import('@/views/TrashView.vue')
  },
  {
    path: '/setting',
    name: 'setting',
    component: () => import('@/views/SettingView.vue')
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('@/views/ProfileView.vue')
  }
]

const router = createRouter({
  history: createWebHistory('/'),
  routes
})

export default router
