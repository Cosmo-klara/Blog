import sharp from 'astro/assets/services/sharp'

// Keep original GIF frames and timing when no transformation was requested.
const imageService: typeof sharp = {
  ...sharp,
  validateOptions(options, config) {
    const { src, width, height, format, widths, densities, quality } = options
    if (
      typeof src !== 'string' && src.format === 'gif' &&
      width === src.width && height === src.height &&
      !format && !widths && !densities && !quality
    ) {
      return { ...options, src: src.src }
    }
    return sharp.validateOptions!(options, config)
  }
}

export default imageService
