import React, { ComponentProps } from 'react';

import type { StoryFn } from '@storybook/react';
import AboutComponent from '../components/about/About';

export default {
    title: 'About',
    component: AboutComponent,
};

const Template: StoryFn<ComponentProps<typeof AboutComponent>> = (args) => (
    <AboutComponent {...args} />
);

export const About = Template.bind({});
About.args = {};