import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import './ui.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Kéo nút rộng 100% vùng chứa. */
  block?: boolean;
  className?: string;
  children: ReactNode;
}

type LinkButtonProps = CommonProps & { to: string };
type NativeButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & {
    to?: undefined;
  };

export type ButtonProps = LinkButtonProps | NativeButtonProps;

export function buttonClass(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  block = false,
  extra = '',
): string {
  return [
    'ui-btn',
    `ui-btn--${variant}`,
    `ui-btn--${size}`,
    block ? 'ui-btn--block' : '',
    extra,
  ]
    .filter(Boolean)
    .join(' ');
}

/** Nút dùng chung; truyền `to` để thành liên kết điều hướng nội bộ. */
export default function Button(props: ButtonProps) {
  const { variant, size, block, className, children } = props;
  const cls = buttonClass(variant, size, block, className);

  if (props.to !== undefined) {
    return (
      <Link to={props.to} className={cls}>
        {children}
      </Link>
    );
  }

  const {
    variant: _v,
    size: _s,
    block: _b,
    className: _c,
    children: _ch,
    to: _to,
    type = 'button',
    ...rest
  } = props;
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  );
}
