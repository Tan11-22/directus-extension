import { defineInterface } from '@directus/extensions-sdk';
import InterfaceComponent from './interface.vue';

export default defineInterface({
	id: 'fe-optimized-wysiwyg',
	name: 'FE-Optimized WYSIWYG',
	icon: 'layers',
	description: 'Directus WYSIWYG (TinyMCE) wrapper with customizable media paths optimized for Front-End developers.',
	component: InterfaceComponent as any,
	types: ['text'],
	localTypes: ['standard'],
	group: 'standard',
	options: [
		{
			field: 'toolbar',
			name: '$t:interfaces.input-rich-text-html.toolbar',
			type: 'json',
			meta: {
				interface: 'select-multiple-dropdown',
				width: 'half',
				options: {
					choices: [
						{ text: 'Undo', value: 'undo' },
						{ text: 'Redo', value: 'redo' },
						{ text: 'Bold', value: 'bold' },
						{ text: 'Italic', value: 'italic' },
						{ text: 'Underline', value: 'underline' },
						{ text: 'Strikethrough', value: 'strikethrough' },
						{ text: 'Subscript', value: 'subscript' },
						{ text: 'Superscript', value: 'superscript' },
						{ text: 'Align Left', value: 'alignleft' },
						{ text: 'Align Center', value: 'aligncenter' },
						{ text: 'Align Right', value: 'alignright' },
						{ text: 'Align Justify', value: 'alignjustify' },
						{ text: 'Numbered List', value: 'numlist' },
						{ text: 'Bulleted List', value: 'bullist' },
						{ text: 'Outdent', value: 'outdent' },
						{ text: 'Indent', value: 'indent' },
						{ text: 'Text Color', value: 'forecolor' },
						{ text: 'Background Color', value: 'backcolor' },
						{ text: 'Remove Format', value: 'removeformat' },
						{ text: 'Horizontal Line', value: 'hr' },
						{ text: 'Link', value: 'link' },
						{ text: 'Image', value: 'image' },
						{ text: 'Media', value: 'media' },
						{ text: 'Table', value: 'table' },
						{ text: 'Source Code', value: 'code' },
						{ text: 'Fullscreen', value: 'fullscreen' },
						{ text: 'Visual Blocks', value: 'visualblocks' },
						{ text: 'Direction LTR', value: 'ltr' },
						{ text: 'Direction RTL', value: 'rtl' },
					],
				},
			},
		},
		{
			field: 'mediaPathFormat',
			name: 'Media URL Format Pattern',
			type: 'string',
			meta: {
				interface: 'input',
				width: 'full',
				options: {
					placeholder: 'e.g. /media/{{id}}-{{filename_download}} or /static/{{title}}',
				},
			},
		},
		{
			field: 'customCSSFile',
			name: 'Custom CSS File (UUID)',
			type: 'string',
			meta: {
				interface: 'input',
				width: 'full',
				options: {
					placeholder: 'Enter the UUID of the custom CSS file from the library',
				},
			},
		},
		{
			field: 'folder',
			name: 'Upload Folder',
			type: 'uuid',
			meta: {
				interface: 'input',
				width: 'half',
			},
		},
		{
			field: 'imageToken',
			name: 'Image Token',
			type: 'string',
			meta: {
				interface: 'input',
				width: 'half',
			},
		},
		{
			field: 'editorConfiguration',
			name: 'Editor Configuration',
			type: 'json',
			meta: {
				interface: 'system-code',
				width: 'full',
				options: {
					language: 'json',
				},
			},
		},
	],
});
