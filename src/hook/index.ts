import { defineHook } from '@directus/extensions-sdk';

export default defineHook(({ filter }) => {
    filter('files.delete', async (keys, meta, context: any) => {
        const { database, exceptions } = context;
        const { ForbiddenException } = exceptions;

        try {
            const fields = await database('directus_fields')
                .where('interface', 'fe-optimized-wysiwyg')
                .select('options');

            const protectedIds = new Set<string>();
            
            for (const field of fields) {
                if (field.options) {
                    const options = typeof field.options === 'string' 
                        ? JSON.parse(field.options) 
                        : field.options;
                        
                    if (options.customCSSFile) {
                        protectedIds.add(options.customCSSFile);
                    }
                }
            }

            for (const key of keys) {
                if (protectedIds.has(key)) {
                    throw new ForbiddenException('This CSS file is currently selected as the TinyMCE Custom CSS and cannot be deleted.');
                }
            }
        } catch (error: any) {
            if (error.code === 'FORBIDDEN' || error.status === 403) {
                throw error;
            }
            
            console.error('Error validating file deletion:', error);
        }
    });
});