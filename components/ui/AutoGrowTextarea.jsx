'use client';

import React, { forwardRef, useCallback, useLayoutEffect, useRef } from 'react';

const AutoGrowTextarea = forwardRef(function AutoGrowTextarea(
  { value, onChange, className = '', minRows = 1, maxHeight = 260, style, ...props },
  forwardedRef
) {
  const localRef = useRef(null);

  const setRefs = useCallback((node) => {
    localRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }, [forwardedRef]);

  const resize = useCallback(() => {
    const node = localRef.current;
    if (!node) return;
    node.style.height = 'auto';
    const lineHeight = Number.parseFloat(getComputedStyle(node).lineHeight) || 22;
    const minHeight = lineHeight * minRows + 16;
    const nextHeight = Math.min(Math.max(node.scrollHeight, minHeight), maxHeight);
    node.style.height = `${nextHeight}px`;
    node.style.overflowY = node.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [maxHeight, minRows]);

  useLayoutEffect(() => { resize(); }, [value, resize]);

  const handleChange = (event) => {
    resize();
    onChange?.(event);
  };

  return (
    <textarea
      {...props}
      ref={setRefs}
      value={value}
      onChange={handleChange}
      rows={minRows}
      className={`p-autogrow-textarea ${className}`.trim()}
      style={{ ...style, height: 'auto', minHeight: 0, maxHeight: `${maxHeight}px`, width: '100%', boxSizing: 'border-box' }}
    />
  );
});

AutoGrowTextarea.displayName = 'AutoGrowTextarea';
export default AutoGrowTextarea;
