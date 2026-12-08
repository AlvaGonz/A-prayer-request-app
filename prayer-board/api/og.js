import { ImageResponse } from '@vercel/og';
import React from 'react';

export const config = {
  runtime: 'edge',
};

const h = React.createElement;

export default function handler() {
  return new ImageResponse(
    h(
      'div',
      {
        style: {
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0c0d17 0%, #16213e 100%)',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        },
      },
      h(
        'svg',
        { width: 180, height: 180, viewBox: '0 0 192 192', style: { marginBottom: '40px' } },
        h(
          'defs',
          null,
          h(
            'linearGradient',
            { id: 'cross', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
            h('stop', { offset: '0%', style: { stopColor: '#e2b96f' } }),
            h('stop', { offset: '100%', style: { stopColor: '#d4a85c' } })
          )
        ),
        h('path', {
          d: 'M96 40 L96 152 M60 76 L132 76',
          stroke: 'url(#cross)',
          strokeWidth: 16,
          strokeLinecap: 'round',
        })
      ),
      h(
        'h1',
        {
          style: {
            fontSize: '72px',
            fontWeight: 'bold',
            color: '#ffffff',
            margin: '0 0 20px 0',
            letterSpacing: '-2px',
          },
        },
        'Prayer Board'
      ),
      h(
        'p',
        {
          style: {
            fontSize: '32px',
            color: '#c9c3b4',
            margin: '0',
            textAlign: 'center',
            maxWidth: '800px',
          },
        },
        'Share prayer requests and pray for one another'
      )
    ),
    { width: 1200, height: 630 }
  );
}
