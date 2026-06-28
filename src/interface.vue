<template>
	<div class="custom-wysiwyg-container">
		<!-- Original Directus WYSIWYG Component -->
		<component
			:is="originalComponentName"
			v-bind="$attrs"
			:value="value"
			:disabled="disabled"
			@input="onInput"
		/>

		<!-- File selector drawer from Directus File Library -->
		<drawer-files
			v-model:active="isDrawerOpen"
			@input="onFileSelect"
		/>

		<!-- Media configuration dialog -->
		<v-dialog
			v-model="isDialogOpen"
			@cancel="closeDialog"
			@esc="closeDialog"
		>
			<v-card class="media-config-card">
				<v-card-title>Media Configuration</v-card-title>
				<v-card-content class="media-config-content">
					<div class="grid-container">
						<div class="preview-panel">
							<div class="preview-header">Preview</div>
							<div class="preview-box">
								<img v-if="mediaType === 'image'" :src="previewSrc" class="preview-element" />
								<video v-else-if="mediaType === 'video'" :src="previewSrc" controls class="preview-element" />
								<audio v-else-if="mediaType === 'audio'" :src="previewSrc" controls class="preview-element" />
								<div v-else class="preview-placeholder">
									<v-icon name="insert_drive_file" size="large" />
									<span>Preview not supported</span>
								</div>
							</div>
						</div>

						<div class="settings-panel">
							<!-- Custom URL Src/Href for SEO -->
							<v-input v-model="mediaSrc" label="URL Path (Src / Href)" placeholder="File path, e.g., /assets/uuid or /media/seo-name.jpg" />

							<div class="field-row">
								<div class="field-col">
									<v-input v-model="mediaWidth" label="Width (px or %)" placeholder="e.g., 100% or 600" />
								</div>
								<div class="field-col">
									<v-input v-model="mediaHeight" label="Height (px)" placeholder="e.g., auto or 400" />
								</div>
							</div>

							<!-- Image Options -->
							<template v-if="mediaType === 'image'">
								<v-input v-model="imageAlt" label="Alt Text (Image description)" placeholder="Alt text for SEO" />
								<div class="checkbox-row">
									<v-checkbox v-model="imageLazy" label="Lazy loading (loading='lazy')" />
								</div>
							</template>

							<!-- Video/Audio Options -->
							<template v-if="mediaType === 'video' || mediaType === 'audio'">
								<div class="checkbox-grid">
									<v-checkbox v-model="mediaAutoplay" label="Autoplay" />
									<v-checkbox v-model="mediaLoop" label="Loop" />
									<v-checkbox v-if="mediaType === 'video'" v-model="mediaMuted" label="Muted" />
									<v-checkbox v-model="mediaControls" label="Show controls" />
								</div>
							</template>

							<!-- Insertion Type (Embed vs Link) -->
							<div class="field-select">
								<div class="select-label">Insertion Type</div>
								<v-select
									v-model="embedType"
									:items="[
										{ text: 'Embed Content', value: 'embed' },
										{ text: 'Download Link', value: 'link' }
									]"
								/>
							</div>

							<v-input
								v-if="embedType === 'link'"
								v-model="linkText"
								label="Link Text"
								placeholder="Download file"
							/>
						</div>
					</div>
				</v-card-content>
				<v-card-actions>
					<v-button secondary @click="closeDialog">Cancel</v-button>
					<v-button @click="insertMedia">Insert into content</v-button>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script lang="ts">
import { defineComponent, ref, onMounted, onUnmounted } from 'vue';
import { useApi } from '@directus/extensions-sdk';

export default defineComponent({
	name: 'CustomWysiwyg',
	inheritAttrs: false,
	props: {
		value: {
			type: String,
			default: '',
		},
		disabled: {
			type: Boolean,
			default: false,
		},
		mediaPathFormat: {
			type: String,
			default: '',
		},
	},
	emits: ['input'],
	setup(props, { emit }) {
		const api = useApi();
		const originalComponentName = 'interface-input-rich-text-html';

		// Drawer and dialog state
		const isDrawerOpen = ref(false);
		const isDialogOpen = ref(false);

		// Selected media data
		const selectedFileId = ref('');
		const mediaSrc = ref('');
		const previewSrc = ref('');
		const mediaType = ref('image'); // image, video, audio, other
		const embedType = ref('embed'); // embed, link
		const linkText = ref('');

		// Configuration parameters
		const mediaWidth = ref('');
		const mediaHeight = ref('');
		
		// Image options
		const imageAlt = ref('');
		const imageLazy = ref(true);

		// Video/Audio options
		const mediaAutoplay = ref(false);
		const mediaLoop = ref(false);
		const mediaMuted = ref(false);
		const mediaControls = ref(true);

		// Intercept TinyMCE toolbar commands
		let intervalId: any = null;
		const boundEditors = new Set<any>();

		const interceptEditor = (editor: any) => {
			if (boundEditors.has(editor)) return;
			boundEditors.add(editor);

			// Intercept standard toolbar commands for Image/Media
			editor.on('BeforeExecCommand', (event: any) => {
				if (event.command === 'mceImage') {
					event.preventDefault();
					openMediaSelectorForType('image');
				} else if (event.command === 'mceMedia') {
					event.preventDefault();
					openMediaSelectorForType('video');
				}
			});

			// Rewrite URLs to load assets in CMS editor iframe
			editor.on('BeforeSetContent', (event: any) => {
				if (!event.content) return;
				try {
					const parser = new DOMParser();
					const doc = parser.parseFromString(event.content, 'text/html');
					const elements = doc.querySelectorAll('[data-directus-src]');
					
					elements.forEach((el) => {
						const directusSrc = el.getAttribute('data-directus-src');
						const attr = el.tagName === 'A' ? 'href' : 'src';
						const seoSrc = el.getAttribute(attr);
						
						if (directusSrc) {
							el.setAttribute(attr, directusSrc);
							if (seoSrc) {
								el.setAttribute('data-seo-src', seoSrc);
							}
						}
					});
					
					event.content = doc.body.innerHTML;
				} catch (e) {
					console.error('Error rewriting URLs on set content:', e);
				}
			});

			// Restore SEO URLs before saving/getting content from the editor
			editor.on('GetContent', (event: any) => {
				if (!event.content) return;
				try {
					const parser = new DOMParser();
					const doc = parser.parseFromString(event.content, 'text/html');
					const elements = doc.querySelectorAll('[data-seo-src]');
					
					elements.forEach((el) => {
						const seoSrc = el.getAttribute('data-seo-src');
						const attr = el.tagName === 'A' ? 'href' : 'src';
						
						if (seoSrc) {
							el.setAttribute(attr, seoSrc);
							el.removeAttribute('data-seo-src');
						}
					});
					
					event.content = doc.body.innerHTML;
				} catch (e) {
					console.error('Error restoring SEO URLs on get content:', e);
				}
			});
		};

		const openMediaSelectorForType = (type: 'image' | 'video') => {
			mediaType.value = type;
			
			// Load parameters if media element is currently selected in editor
			const tinymce = (window as any).tinymce;
			if (tinymce && tinymce.activeEditor) {
				const node = tinymce.activeEditor.selection.getNode();
				if (node) {
					// Handle video/audio containers by checking their source element
					let mediaNode = node;
					if (node.nodeName === 'VIDEO' || node.nodeName === 'AUDIO') {
						mediaNode = node.querySelector('source') || node;
					}

					if (mediaNode.nodeName === 'IMG' || mediaNode.nodeName === 'SOURCE' || mediaNode.nodeName === 'A') {
						const src = mediaNode.getAttribute('data-seo-src') || mediaNode.getAttribute('src') || '';
						const directusSrc = mediaNode.getAttribute('data-directus-src') || mediaNode.getAttribute('src') || '';
						
						if (directusSrc && directusSrc.includes('/assets/')) {
							const parts = directusSrc.split('/assets/');
							const fileId = parts[1]?.split('?')[0] || '';
							if (fileId) {
								selectedFileId.value = fileId;
								mediaSrc.value = src;
								previewSrc.value = directusSrc;
								
								// Width/height can be on the container node or the image itself
								mediaWidth.value = node.getAttribute('width') || node.style.width || '';
								mediaHeight.value = node.getAttribute('height') || node.style.height || '';

								if (node.nodeName === 'IMG') {
									mediaType.value = 'image';
									imageAlt.value = node.getAttribute('alt') || '';
									imageLazy.value = node.getAttribute('loading') === 'lazy';
									embedType.value = 'embed';
								} else if (node.nodeName === 'VIDEO') {
									mediaType.value = 'video';
									mediaAutoplay.value = node.hasAttribute('autoplay');
									mediaLoop.value = node.hasAttribute('loop');
									mediaMuted.value = node.hasAttribute('muted');
									mediaControls.value = node.hasAttribute('controls');
									embedType.value = 'embed';
								} else if (node.nodeName === 'AUDIO') {
									mediaType.value = 'audio';
									mediaAutoplay.value = node.hasAttribute('autoplay');
									mediaLoop.value = node.hasAttribute('loop');
									mediaControls.value = node.hasAttribute('controls');
									embedType.value = 'embed';
								}
								isDialogOpen.value = true;
								return;
							}
						}
					}
				}
			}
			isDrawerOpen.value = true;
		};

		const onFileSelect = async (selection: any) => {
			if (!selection) return;
			const fileId = Array.isArray(selection) ? selection[0] : selection;
			if (!fileId) return;

			selectedFileId.value = fileId;
			previewSrc.value = `/assets/${fileId}`;
			isDrawerOpen.value = false;

			try {
				const response = await api.get(`/files/${fileId}`);
				const fileData = response.data.data;
				const mime = fileData.type || '';

				if (mime.startsWith('image/')) {
					mediaType.value = 'image';
					embedType.value = 'embed';
				} else if (mime.startsWith('video/')) {
					mediaType.value = 'video';
					embedType.value = 'embed';
				} else if (mime.startsWith('audio/')) {
					mediaType.value = 'audio';
					embedType.value = 'embed';
				} else {
					mediaType.value = 'other';
					embedType.value = 'link';
				}

				// Apply path formatting pattern if configured
				let formattedSrc = `/assets/${fileId}`;
				if (props.mediaPathFormat) {
					formattedSrc = props.mediaPathFormat
						.replace(/\{\{id\}\}/g, fileData.id || '')
						.replace(/\{\{title\}\}/g, fileData.title || '')
						.replace(/\{\{filename_download\}\}/g, fileData.filename_download || '')
						.replace(/\{\{filename\}\}/g, fileData.filename_download || '');
				}
				mediaSrc.value = formattedSrc;

				linkText.value = fileData.title || fileData.filename_download || 'Download file';
				mediaWidth.value = '';
				mediaHeight.value = '';
				imageAlt.value = fileData.description || '';
				imageLazy.value = true;
				
				// Reset video/audio options
				mediaAutoplay.value = false;
				mediaLoop.value = false;
				mediaMuted.value = false;
				mediaControls.value = true;

				isDialogOpen.value = true;
			} catch (error) {
				console.error('Error fetching file details from Directus:', error);
				// Basic fallback
				mediaSrc.value = `/assets/${fileId}`;
				mediaType.value = 'image';
				embedType.value = 'embed';
				isDialogOpen.value = true;
			}
		};

		const closeDialog = () => {
			isDialogOpen.value = false;
		};

		const insertMedia = () => {
			let html = '';
			const src = mediaSrc.value;
			const directusSrc = `/assets/${selectedFileId.value}`;
			const widthAttr = mediaWidth.value ? ` width="${mediaWidth.value}"` : '';
			const heightAttr = mediaHeight.value ? ` height="${mediaHeight.value}"` : '';

			if (embedType.value === 'link') {
				html = `<a href="${src}" data-directus-src="${directusSrc}" target="_blank" rel="noopener noreferrer">${linkText.value || 'Link'}</a>`;
			} else {
				if (mediaType.value === 'image') {
					const altAttr = imageAlt.value ? ` alt="${imageAlt.value}"` : '';
					const lazyAttr = imageLazy.value ? ' loading="lazy"' : '';
					html = `<img src="${src}" data-directus-src="${directusSrc}"${widthAttr}${heightAttr}${altAttr}${lazyAttr} />`;
				} else if (mediaType.value === 'video') {
					const autoplay = mediaAutoplay.value ? ' autoplay' : '';
					const loop = mediaLoop.value ? ' loop' : '';
					const muted = mediaMuted.value ? ' muted' : '';
					const controls = mediaControls.value ? ' controls' : '';
					html = `<video${widthAttr}${heightAttr}${autoplay}${loop}${muted}${controls}><source src="${src}" data-directus-src="${directusSrc}" type="video/mp4" /></video>`;
				} else if (mediaType.value === 'audio') {
					const autoplay = mediaAutoplay.value ? ' autoplay' : '';
					const loop = mediaLoop.value ? ' loop' : '';
					const controls = mediaControls.value ? ' controls' : '';
					html = `<audio${autoplay}${loop}${controls}><source src="${src}" data-directus-src="${directusSrc}" type="audio/mpeg" /></audio>`;
				}
			}

			const tinymce = (window as any).tinymce;
			if (tinymce && tinymce.activeEditor) {
				const node = tinymce.activeEditor.selection.getNode();
				if (node && (node.nodeName === 'IMG' || node.nodeName === 'VIDEO' || node.nodeName === 'AUDIO')) {
					tinymce.activeEditor.selection.setContent(html);
				} else {
					tinymce.activeEditor.insertContent(html);
				}
				emit('input', tinymce.activeEditor.getContent());
			}

			closeDialog();
		};

		const onInput = (newValue: string) => {
			emit('input', newValue);
		};

		onMounted(() => {
			intervalId = setInterval(() => {
				const tinymce = (window as any).tinymce;
				if (tinymce) {
					clearInterval(intervalId);

					// Intercept already initialized editors
					if (tinymce.editors) {
						tinymce.editors.forEach((editor: any) => {
							interceptEditor(editor);
						});
					}

					// Listen for future editors
					tinymce.on('AddEditor', (e: any) => {
						interceptEditor(e.editor);
					});
				}
			}, 500);
		});

		onUnmounted(() => {
			if (intervalId) clearInterval(intervalId);
		});

		return {
			originalComponentName,
			isDrawerOpen,
			isDialogOpen,
			mediaSrc,
			previewSrc,
			mediaType,
			embedType,
			linkText,
			mediaWidth,
			mediaHeight,
			imageAlt,
			imageLazy,
			mediaAutoplay,
			mediaLoop,
			mediaMuted,
			mediaControls,
			onFileSelect,
			closeDialog,
			insertMedia,
			onInput,
		};
	},
});
</script>

<style scoped>
.custom-wysiwyg-container {
	width: 100%;
}

.media-config-card {
	width: 100%;
	max-width: 800px;
	border-radius: 12px;
}

.media-config-content {
	padding: 16px;
}

.grid-container {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 20px;
}

@media (max-width: 600px) {
	.grid-container {
		grid-template-columns: 1fr;
	}
}

.preview-panel {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.preview-header {
	font-weight: 600;
	color: var(--theme--foreground-subdued, var(--foreground-subdued));
}

.preview-box {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	height: 250px;
	border: 2px dashed var(--theme--border-color, var(--border-normal));
	border-radius: 8px;
	overflow: hidden;
	background-color: var(--theme--background-subdued, var(--background-normal));
}

.preview-element {
	max-width: 100%;
	max-height: 100%;
	object-fit: contain;
}

.preview-placeholder {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8px;
	color: var(--theme--foreground-subdued, var(--foreground-subdued));
}

.settings-panel {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.field-row {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 12px;
}

.checkbox-row {
	margin-top: 4px;
}

.checkbox-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 8px;
	margin-top: 4px;
}

.field-select {
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.select-label {
	font-size: 12px;
	color: var(--theme--foreground-subdued, var(--foreground-subdued));
}
</style>
