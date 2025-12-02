FROM docker.io/php:8.2-fpm-alpine

# Install required packages
RUN apk add --no-cache shadow

# Create nginx user with correct UID/GID to match nginx container
RUN addgroup -g 82 -S nginx
RUN adduser -u 82 -D -S -G nginx -s /bin/sh nginx

# Create necessary directories
RUN mkdir -p /var/www/api /var/www/storage

# Now change ownership (user exists now)
RUN chown -R nginx:nginx /var/www

# Configure PHP-FPM to run as nginx user and listen on all interfaces
RUN sed -i 's/user = www-data/user = nginx/g' /usr/local/etc/php-fpm.d/www.conf && \
    sed -i 's/group = www-data/group = nginx/g' /usr/local/etc/php-fpm.d/www.conf && \
    sed -i 's/listen.owner = www-data/listen.owner = nginx/g' /usr/local/etc/php-fpm.d/www.conf && \
    sed -i 's/listen.group = www-data/listen.group = nginx/g' /usr/local/etc/php-fpm.d/www.conf && \
    sed -i 's/listen = 127.0.0.1:9000/listen = 0.0.0.0:9000/g' /usr/local/etc/php-fpm.d/www.conf

# Install any PHP extensions you might need (uncomment as needed)
# RUN docker-php-ext-install pdo pdo_mysql mysqli

EXPOSE 9000

# Switch to nginx user
USER nginx

CMD ["php-fpm"]
