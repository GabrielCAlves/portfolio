import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import HomePage from '../views/Home.vue'

// Rotas da aplicação; atualmente a página inicial é a única rota ativa.
const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'homePage',
    component: HomePage
  },
  // {
  //   path: '/about',
  //   name: 'about',
  //   // route level code-splitting
  //   // this generates a separate chunk (about.[hash].js) for this route
  //   // which is lazy-loaded when the route is visited.
  //   //component: () => import(/* webpackChunkName: "about" */ '../views/AboutView.vue')
  // }
]

// Usa o histórico de URL do navegador e associa os caminhos definidos acima.
const router = createRouter({
  history: createWebHistory(/*process.env.BASE_URL*/),
  routes
})

export default router
