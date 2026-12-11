import React, { ComponentProps } from 'react';

import type { StoryFn } from '@storybook/react';
import Homepage from '../components/homepage/Homepage';

export default {
  title: 'Homepage',
  component: Homepage,
};

const Template: StoryFn<ComponentProps<typeof Homepage>> = (args) => (
  <Homepage {...args} />
);

export const HomePage = Template.bind({});
HomePage.args = {};
