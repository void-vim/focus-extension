'use strict';

const FS_PRESETS = {
  'youtube.com': {
    features: [
      {
        id: 'yt-home-feed',
        label: 'Hide homepage',
        selectors: ['ytd-browse[page-subtype="home"]'],
      },
      {
        id: 'yt-comments',
        label: 'Hide comments',
        selectors: ['#comments'],
      },
      {
        id: 'yt-related',
        label: 'Hide Related',
        selectors: ['#secondary'],
      },
      {
        id: 'yt-shorts',
        label: 'Hide shorts',
        selectors: ['ytd-rich-shelf-renderer[is-shorts]', 'ytd-reel-shelf-renderer'],
      },
    ],
  },
  'reddit.com': {
    features: [
      {
        id: 'rd-home',
        label: 'Hide home feed',
        selectors: ['shreddit-feed[reload-url*="home-feed"]'],
      },
      {
        id: 'rd-popular',
        label: 'Hide popular feed',
        selectors: ['shreddit-feed[reload-url*="popular-feed"]'],
      },
      {
        id: 'rd-recent',
        label: 'Hide recent posts',
        selectors: ['#right-sidebar-contents'],
      },
    ],
  },
};
