import { ROUTES } from '../constants/routes';

export default defineNuxtRouteMiddleware(async (to) => {
  const nuxtApp = useNuxtApp();

  const sessionStore = useSessionStore(nuxtApp.$pinia);

  await callOnce(sessionStore.fetchSession);

  if (sessionStore.isAuthenticated) {
    if (to.meta.accessibleAfterLogin === false && sessionStore.isAdmin) {
      return navigateTo(ROUTES.AFTER_LOGIN_HOMEPAGE);
    } else if (
      to.meta.accessibleAfterLogin === false &&
      sessionStore.isLeavesRequester
    ) {
      return navigateTo(ROUTES.LEAVES_REQUEST_PAGE);
    }
  }

  if (
    to.path.includes(ROUTES.LEAVES_MANAGMENT_PAGE) &&
    !(sessionStore.isAdmin || sessionStore.isLeavesManager)
  ) {
    return navigateTo(ROUTES.LEAVES_REQUEST_PAGE);
  }

  if (
    to.path.includes(ROUTES.LEAVES_REQUEST_PAGE) &&
    !(
      sessionStore.isLeavesRequester ||
      sessionStore.isAdmin ||
      sessionStore.isLeavesManager
    )
  ) {
    return navigateTo(ROUTES.ROOT_PAGE);
  }

  if (to.path.includes(ROUTES.DASHBOARD_PAGE) && !sessionStore.isAdmin) {
    return navigateTo(ROUTES.ROOT_PAGE);
  }

  if (to.path === ROUTES.DASHBOARD_PAGE && !sessionStore.isAuthenticated) {
    return navigateTo(ROUTES.LOGIN_PAGE);
  }
});
