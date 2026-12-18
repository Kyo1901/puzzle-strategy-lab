import type { MDXComponents } from 'mdx/types'
import type { ComponentPropsWithoutRef } from 'react'
import { Link } from 'react-router'
import { Note } from './LearnLayout'
import styles from './LearnLayout.module.css'

/** 모든 게임 MDX 에 공통으로 넣는 컴포넌트와 기본 태그 대체 */
export const BASE_MDX_COMPONENTS: MDXComponents = {
  Note,
  // 사이트 안 링크(/로 시작)는 해시 라우터를 거치도록 Link 로 바꾼다
  a: ({ href = '', ...rest }: ComponentPropsWithoutRef<'a'>) =>
    href.startsWith('/') ? <Link to={href} {...rest} /> : <a href={href} target="_blank" rel="noreferrer" {...rest} />,
  // 넓은 표는 가로 스크롤
  table: (props: ComponentPropsWithoutRef<'table'>) => (
    <div className={styles.tableWrap}>
      <table {...props} />
    </div>
  ),
}
