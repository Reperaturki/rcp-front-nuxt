import { ROUTES } from "../constants/routes";

export default defineNuxtRouteMiddleware(async (to) => {
  const nuxtApp = useNuxtApp();

  const sessionStore = useSessionStore(nuxtApp.$pinia);

  await callOnce(sessionStore.fetchSession);

  if (sessionStore.isAuthenticated) {
    if (to.meta.accessibleAfterLogin === false) {
      return navigateTo(ROUTES.AFTER_LOGIN_HOMEPAGE);
    }
  }

  if (to.path.includes(ROUTES.DASHBOARD_PAGE) && !sessionStore.isAdmin) {
    return navigateTo(ROUTES.ROOT_PAGE);
  }

  if (to.path === ROUTES.DASHBOARD_PAGE && !sessionStore.isAuthenticated) {
    return navigateTo(ROUTES.LOGIN_PAGE);
  }
});
