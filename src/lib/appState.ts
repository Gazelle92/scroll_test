/**
 * 첫 화면(새로고침·첫 진입)인지, 사이트 안에서 페이지를 옮겨 온 것인지 가른다.
 * 이 모듈은 레이아웃(SmoothScroll)이 불러와 첫 화면에서 바로 읽히므로, 그때의 주소가 "처음 들어온 주소"다.
 * (페이지 부분은 레이아웃보다 늦게 살아날 수 있어 "첫 그림이 끝났는가"로는 가를 수 없다)
 */
const initialPath = typeof window === "undefined" ? null : window.location.pathname;

/**
 * 지금 그리는 페이지(pathname — usePathname 값)가 사이트 안에서 옮겨 온 페이지인가(처음 들어온 주소와 다르면).
 * 주소창(location)은 새 페이지를 다 그린 뒤에 바뀌므로 그리는 중에는 usePathname 값으로 비교한다. 서버에서는 늘 false
 */
export function arrivedByNavigation(pathname: string) {
  return initialPath !== null && pathname !== initialPath;
}
