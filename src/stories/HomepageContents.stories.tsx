import React, { ComponentProps } from 'react';

import type { StoryFn } from '@storybook/react';
import HomepageContents from '../components/homepageContents/HomepageContents';

export default {
  title: 'Homepage CTA',
  component: HomepageContents,
};

const Template: StoryFn<ComponentProps<typeof HomepageContents>> = (args) => (
  <HomepageContents {...args} />
);

export const HomePageContents = Template.bind({});
HomePageContents.args = {};
