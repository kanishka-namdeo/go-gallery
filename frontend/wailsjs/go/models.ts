export namespace services {
	
	export class FolderInfo {
	    name: string;
	    path: string;
	
	    static createFrom(source: any = {}) {
	        return new FolderInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.path = source["path"];
	    }
	}
	export class ImageInfo {
	    name: string;
	    path: string;
	    size: number;
	    modTime: string;
	    width: number;
	    height: number;
	
	    static createFrom(source: any = {}) {
	        return new ImageInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.path = source["path"];
	        this.size = source["size"];
	        this.modTime = source["modTime"];
	        this.width = source["width"];
	        this.height = source["height"];
	    }
	}
	export class ImageMetadata {
	    width: number;
	    height: number;
	    format: string;
	    size: number;
	    modTime: string;
	
	    static createFrom(source: any = {}) {
	        return new ImageMetadata(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.width = source["width"];
	        this.height = source["height"];
	        this.format = source["format"];
	        this.size = source["size"];
	        this.modTime = source["modTime"];
	    }
	}

}

