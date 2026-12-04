import React from 'react';
import {
  Badge,
  Banner,
  BreadcrumbItem,
  Breadcrumbs,
  Button,
  Card,
  Citation,
  Theme,
} from '@astryxdesign/core';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

function joinClasses(...parts) {
  return parts.filter(Boolean).join(' ');
}

function extractLabel(label, children, fallback = 'Action') {
  if (typeof label === 'string' && label.trim()) return label;
  if (typeof children === 'string' && children.trim()) return children;
  if (typeof children === 'number') return String(children);
  return fallback;
}

const BUTTON_VARIANT_CLASS = {
  primary: 'tl-btn tl-btn-primary',
  secondary: 'tl-btn tl-btn-secondary',
  ghost: 'tl-btn tl-btn-ghost',
  destructive: 'tl-btn tl-btn-danger',
};

const BUTTON_ASTRYX_VARIANT = {
  primary: 'primary',
  secondary: 'secondary',
  ghost: 'ghost',
  destructive: 'destructive',
};

const BADGE_VARIANT_CLASS = {
  neutral: 'tl-pill',
  info: 'tl-pill',
  amber: 'tl-pill tl-pill-amber',
  warning: 'tl-pill tl-pill-amber',
  emerald: 'tl-pill tl-pill-emerald',
  success: 'tl-pill tl-pill-emerald',
  danger: 'tl-pill tl-pill-danger',
  error: 'tl-pill tl-pill-danger',
};

const BADGE_ASTRYX_VARIANT = {
  neutral: 'neutral',
  info: 'neutral',
  amber: 'warning',
  warning: 'warning',
  emerald: 'success',
  success: 'success',
  danger: 'error',
  error: 'error',
};

export function AstryxThemeProvider({ mode = 'dark', children }) {
  const safeMode = mode === 'light' || mode === 'dark' ? mode : 'dark';
  return (
    <Theme theme={neutralTheme} mode={safeMode}>
      {children}
    </Theme>
  );
}

export function AstryxButton({
  variant = 'primary',
  size = 'md',
  label,
  children,
  href,
  onClick,
  icon,
  endContent,
  type = 'button',
  isDisabled = false,
  disabled = false,
  target,
  rel,
  className = '',
  ...rest
}) {
  const resolvedLabel = extractLabel(label, children, rest['aria-label'] || 'Action');
  const variantClass = BUTTON_VARIANT_CLASS[variant] || BUTTON_VARIANT_CLASS.secondary;
  const astryxVariant = BUTTON_ASTRYX_VARIANT[variant] || 'secondary';
  const sizeClass = size === 'sm' ? 'tl-btn-sm' : size === 'lg' ? 'tl-btn-lg' : '';

  return (
    <Button
      label={resolvedLabel}
      variant={astryxVariant}
      size={size}
      type={type}
      href={href}
      target={target}
      rel={rel}
      onClick={onClick}
      icon={icon}
      endContent={endContent}
      isDisabled={Boolean(isDisabled || disabled)}
      className={joinClasses(variantClass, sizeClass, className)}
      {...rest}
    >
      {children}
    </Button>
  );
}

export function AstryxBadge({
  variant = 'neutral',
  tone,
  label,
  children,
  icon,
  className = '',
  ...rest
}) {
  const key = tone || variant || 'neutral';
  const variantClass = BADGE_VARIANT_CLASS[key] || BADGE_VARIANT_CLASS.neutral;
  const astryxVariant = BADGE_ASTRYX_VARIANT[key] || 'neutral';
  const content = label !== undefined ? label : children;

  return (
    <Badge
      variant={astryxVariant}
      label={content}
      icon={icon}
      className={joinClasses(variantClass, className)}
      {...rest}
    />
  );
}

export function AstryxBanner({
  status = 'info',
  title,
  description,
  icon,
  endContent,
  isDismissable = false,
  onDismiss,
  dismissLabel,
  collapsible = false,
  children,
  className = '',
  ...rest
}) {
  return (
    <Banner
      status={status}
      title={title}
      description={description}
      icon={icon}
      endContent={endContent}
      isDismissable={isDismissable}
      onDismiss={onDismiss}
      dismissLabel={dismissLabel}
      collapsible={collapsible}
      className={joinClasses('tl-astryx-banner', className)}
      {...rest}
    >
      {children}
    </Banner>
  );
}

export function AstryxBreadcrumbs({
  items,
  label = 'Breadcrumb',
  separator = '/',
  variant = 'default',
  children,
  className = '',
  ...rest
}) {
  const renderedItems =
    Array.isArray(items) && items.length > 0
      ? items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const isCurrent = Boolean(item.current || item.isCurrent || (!item.href && isLast));
          return (
            <BreadcrumbItem
              key={`${item.href || 'cur'}-${idx}`}
              href={isCurrent ? undefined : item.href}
              isCurrent={isCurrent}
            >
              {item.label}
            </BreadcrumbItem>
          );
        })
      : children;

  return (
    <Breadcrumbs
      label={label}
      separator={separator}
      variant={variant}
      className={joinClasses('tl-breadcrumb', className)}
      {...rest}
    >
      {renderedItems}
    </Breadcrumbs>
  );
}

export { BreadcrumbItem as AstryxBreadcrumbItem };

export function AstryxCard({
  variant = 'default',
  elevation = 'none',
  padding,
  className = '',
  children,
  ...rest
}) {
  return (
    <Card
      variant={variant}
      elevation={elevation}
      padding={padding}
      className={joinClasses('tl-card', className)}
      {...rest}
    >
      {children}
    </Card>
  );
}

export function AstryxCitation({
  source,
  title,
  url,
  number = 1,
  variant = 'label',
  className = '',
  ...rest
}) {
  const resolvedSource =
    source && typeof source === 'object'
      ? source
      : {
          title: title || 'Primary source',
          url,
        };

  return (
    <Citation
      source={resolvedSource}
      number={number}
      variant={variant}
      className={joinClasses('tl-astryx-citation', className)}
      {...rest}
    />
  );
}
