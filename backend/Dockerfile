# Image backend dan queue worker untuk laptop/demo (bukan production).
FROM node:24-bookworm-slim AS tooling
WORKDIR /tooling
COPY tooling/package.json tooling/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM php:8.4-cli-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libzip-dev python3 python3-venv \
    && docker-php-ext-install pdo_mysql zip pcntl \
    && pecl install redis && docker-php-ext-enable redis \
    && python3 -m venv /opt/semgrep \
    && /opt/semgrep/bin/pip install --no-cache-dir semgrep==1.180.0 \
    && ln -s /opt/semgrep/bin/semgrep /usr/local/bin/semgrep \
    && rm -rf /var/lib/apt/lists/* /tmp/pear

# Batas upload ZIP 50 MB; versi PHP tidak dikirim di header.
RUN printf 'upload_max_filesize=50M\npost_max_size=55M\nexpose_php=Off\n' > /usr/local/etc/php/conf.d/app.ini

COPY --from=tooling /usr/local/bin/node /usr/local/bin/node
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction
COPY . .
COPY --from=tooling /tooling/node_modules tooling/node_modules
RUN mkdir -p storage/app/private/uploads storage/app/private/workspaces storage/framework/cache/data \
        storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --optimize --no-dev \
    && chown -R www-data:www-data storage bootstrap/cache

# www-data tidak punya home yang bisa ditulis; tanpa ini `semgrep` dan `tinker` manual gagal.
ENV HOME=/tmp
USER www-data
EXPOSE 8000
# --no-reload diperlukan agar PHP_CLI_SERVER_WORKERS berlaku dan seluruh environment diteruskan.
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000", "--no-reload"]
